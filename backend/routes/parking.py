# -*- coding: utf-8 -*-
"""
恒兆公馆车位开盘小程序 - 车位相关API
"""

from flask import Blueprint, request, jsonify, current_app
from flask_jwt_extended import jwt_required, get_jwt_identity, get_jwt
from extensions import db
from models import User, Parking, Favorite, Purchase
from datetime import datetime
from sqlalchemy import and_, or_, case, func
from sqlalchemy.exc import IntegrityError

parking_bp = Blueprint('parking', __name__)

@parking_bp.route('/', methods=['GET'])
def get_parkings():
    """获取车位列表（兼容 miniprogram 的 /api/parkings 调用）"""
    try:
        floor = request.args.get('floor')
        status = request.args.get('status')
        page = request.args.get('page', 1, type=int)
        per_page = request.args.get('per_page', 20, type=int)
        limit = request.args.get('limit', 20, type=int)
        type_filter = request.args.get('type')

        # 优先使用 limit 参数，如果没有则使用 per_page
        if request.args.get('limit'):
            per_page = min(limit, 50)  # 限制最大50条

        # 构建查询条件
        query = Parking.query

        # 过滤楼层（处理 undefined 值）
        if floor is not None and floor != 'undefined':
            try:
                floor_int = int(floor)
                query = query.filter(Parking.floor == floor_int)
            except (ValueError, TypeError):
                pass

        # 过滤状态
        if status and status != 'undefined':
            query = query.filter(Parking.status == status)

        # 根据类型过滤
        if type_filter and type_filter != 'undefined':
            if type_filter == 'available':
                query = query.filter(Parking.status == 'available')
            elif type_filter == 'sold':
                query = query.filter(Parking.status == 'sold')

        # 分页查询
        pagination = query.paginate(
            page=page, per_page=per_page, error_out=False
        )

        parkings = [parking.to_dict() for parking in pagination.items]

        return jsonify({
            'success': True,
            'data': {
                'parkings': parkings,
                'pagination': {
                    'page': page,
                    'per_page': per_page,
                    'total': pagination.total,
                    'pages': pagination.pages,
                    'has_prev': pagination.has_prev,
                    'has_next': pagination.has_next
                }
            }
        })

    except Exception as e:
        current_app.logger.error(f'获取车位列表错误: {str(e)}')
        return jsonify({
            'success': False,
            'message': '获取车位列表失败'
        }), 500

@parking_bp.route('/floor/<int:floor>', methods=['GET'])
def get_parkings_by_floor(floor):
    """获取指定楼层的车位"""
    try:
        page = request.args.get('page', 1, type=int)
        per_page = request.args.get('per_page', 50, type=int)
        status = request.args.get('status')
        limit = request.args.get('limit', 50, type=int)

        # 优先使用 limit 参数
        if request.args.get('limit'):
            per_page = min(limit, 100)

        query = Parking.query.filter(Parking.floor == floor)

        if status:
            query = query.filter(Parking.status == status)

        pagination = query.order_by(Parking.number).paginate(
            page=page, per_page=per_page, error_out=False
        )

        parkings = [parking.to_dict() for parking in pagination.items]

        return jsonify({
            'success': True,
            'data': {
                'floor': floor,
                'parkings': parkings,
                'pagination': {
                    'page': page,
                    'per_page': per_page,
                    'total': pagination.total,
                    'pages': pagination.pages,
                    'has_prev': pagination.has_prev,
                    'has_next': pagination.has_next
                }
            }
        })

    except Exception as e:
        current_app.logger.error(f'获取楼层车位错误: {str(e)}')
        return jsonify({
            'success': False,
            'message': '获取楼层车位失败'
        }), 500

@parking_bp.route('/floors', methods=['GET'])
def get_floors():
    """获取所有楼层信息"""
    try:
        floors = db.session.query(
            Parking.floor,
            func.count(Parking.id).label('total'),
            func.sum(case((Parking.status == 'available', 1), else_=0)).label('available'),
            func.sum(case((Parking.status == 'reserved', 1), else_=0)).label('reserved'),
            func.sum(case((Parking.status == 'sold', 1), else_=0)).label('sold')
        ).group_by(Parking.floor).all()

        floor_data = []
        for floor, total, available, reserved, sold in floors:
            floor_data.append({
                'floor': floor,
                'name': f'B{abs(floor)}层' if floor < 0 else f'{floor}层',
                'total': total,
                'available': available or 0,
                'reserved': reserved or 0,
                'sold': sold or 0,
                'sold_rate': round((sold or 0) / total * 100, 2) if total > 0 else 0
            })

        # 按楼层排序
        floor_data.sort(key=lambda x: x['floor'], reverse=True)

        return jsonify({
            'success': True,
            'data': floor_data
        })

    except Exception as e:
        current_app.logger.error(f'获取楼层信息错误: {str(e)}')
        return jsonify({
            'success': False,
            'message': '获取楼层信息失败'
        }), 500

@parking_bp.route('/stats', methods=['GET'])
def get_parking_stats():
    """获取车位总体统计信息"""
    try:
        # 获取车位的直接状态统计
        parking_stats = db.session.query(
            func.count(Parking.id).label('total'),
            func.sum(case((Parking.status == 'available', 1), else_=0)).label('available'),
            func.sum(case((Parking.status == 'reserved', 1), else_=0)).label('reserved'),
            func.sum(case((Parking.status == 'sold', 1), else_=0)).label('sold')
        ).first()

        # 获取认购记录中的状态统计（作为补充）
        purchase_stats = db.session.query(
            func.count(Purchase.id).label('total_purchases'),
            func.sum(case((Purchase.status == 'confirmed', 1), else_=0)).label('confirmed_purchases')
        ).first()

        # 如果车位状态中的reserved数量为0，但存在认购记录，则使用认购记录统计
        reserved_count = parking_stats.reserved or 0
        confirmed_purchases = purchase_stats.confirmed_purchases or 0
        if reserved_count == 0 and confirmed_purchases > 0:
            # 通过查询实际被认购的车位来获取reserved统计
            reserved_parkings = db.session.query(Parking.id)\
                .join(Purchase, Parking.id == Purchase.parking_id)\
                .filter(Purchase.status == 'confirmed')\
                .filter(Parking.status != 'sold')\
                .count()
            reserved_count = reserved_parkings

        stats = {
            'total': parking_stats.total or 0,
            'available': parking_stats.available or 0,
            'reserved': reserved_count,
            'sold': parking_stats.sold or 0
        }

        # 计算各种比率
        if stats['total'] > 0:
            stats['available_rate'] = round(stats['available'] / stats['total'] * 100, 2)
            stats['reserved_rate'] = round(stats['reserved'] / stats['total'] * 100, 2)
            stats['sold_rate'] = round(stats['sold'] / stats['total'] * 100, 2)
        else:
            stats['available_rate'] = 0
            stats['reserved_rate'] = 0
            stats['sold_rate'] = 0

        return jsonify({
            'success': True,
            'data': stats
        })

    except Exception as e:
        current_app.logger.error(f'获取车位统计错误: {str(e)}')
        return jsonify({
            'success': False,
            'message': '获取车位统计失败'
        }), 500

@parking_bp.route('/search', methods=['GET'])
def search_parkings():
    """搜索车位"""
    try:
        query = request.args.get('query', '').strip()
        page = request.args.get('page', 1, type=int)
        per_page = request.args.get('per_page', 20, type=int)
        floor = request.args.get('floor', type=int)
        status = request.args.get('status')
        min_price = request.args.get('min_price', type=float)
        max_price = request.args.get('max_price', type=float)

        db_query = Parking.query

        # 搜索车位编号或ID
        if query:
            db_query = db_query.filter(
                or_(
                    Parking.number.contains(query),
                    Parking.id.contains(query)
                )
            )

        # 楼层过滤
        if floor is not None:
            db_query = db_query.filter(Parking.floor == floor)

        # 状态过滤
        if status:
            db_query = db_query.filter(Parking.status == status)

        # 价格范围过滤
        if min_price is not None:
            db_query = db_query.filter(Parking.price >= min_price)
        if max_price is not None:
            db_query = db_query.filter(Parking.price <= max_price)

        pagination = db_query.order_by(Parking.floor.desc(), Parking.number).paginate(
            page=page, per_page=per_page, error_out=False
        )

        parkings = [parking.to_dict() for parking in pagination.items]

        return jsonify({
            'success': True,
            'data': {
                'query': query,
                'parkings': parkings,
                'pagination': {
                    'page': page,
                    'per_page': per_page,
                    'total': pagination.total,
                    'pages': pagination.pages,
                    'has_prev': pagination.has_prev,
                    'has_next': pagination.has_next
                }
            }
        })

    except Exception as e:
        current_app.logger.error(f'搜索车位错误: {str(e)}')
        return jsonify({
            'success': False,
            'message': '搜索车位失败'
        }), 500

@parking_bp.route('/<parking_id>', methods=['GET'])
def get_parking_detail(parking_id):
    """获取车位详情"""
    try:
        parking = Parking.query.get(parking_id)

        if not parking:
            return jsonify({
                'success': False,
                'message': '车位不存在'
            }), 404

        return jsonify({
            'success': True,
            'data': parking.to_dict()
        })

    except Exception as e:
        current_app.logger.error(f'获取车位详情错误: {str(e)}')
        return jsonify({
            'success': False,
            'message': '获取车位详情失败'
        }), 500

@parking_bp.route('/favorites', methods=['POST'])
@jwt_required()
def add_favorite():
    """添加收藏"""
    try:
        current_user_id = int(get_jwt_identity())
        data = request.get_json()
        parking_id = data.get('parking_id')

        if not parking_id:
            return jsonify({
                'success': False,
                'message': '车位ID不能为空'
            }), 400

        # 检查车位是否存在
        parking = Parking.query.get(parking_id)
        if not parking:
            return jsonify({
                'success': False,
                'message': '车位不存在'
            }), 404

        # 检查是否已收藏
        existing_favorite = Favorite.query.filter_by(
            user_id=current_user_id,
            parking_id=parking_id
        ).first()

        if existing_favorite:
            return jsonify({
                'success': False,
                'message': '已收藏该车位'
            }), 400

        # 检查收藏数量限制
        favorite_count = Favorite.query.filter_by(user_id=current_user_id).count()
        max_favorites = current_app.config.get('MAX_FAVORITES_PER_USER', 5)

        if favorite_count >= max_favorites:
            return jsonify({
                'success': False,
                'message': f'最多只能收藏{max_favorites}个车位'
            }), 400

        # 添加收藏
        favorite = Favorite(
            user_id=current_user_id,
            parking_id=parking_id
        )

        # 更新车位收藏数
        parking.favorite_count += 1

        db.session.add(favorite)
        db.session.commit()

        return jsonify({
            'success': True,
            'message': '收藏成功',
            'data': favorite.to_dict()
        })

    except IntegrityError:
        db.session.rollback()
        return jsonify({
            'success': False,
            'message': '收藏失败，请重试'
        }), 400
    except Exception as e:
        db.session.rollback()
        current_app.logger.error(f'添加收藏错误: {str(e)}')
        return jsonify({
            'success': False,
            'message': '收藏失败'
        }), 500

@parking_bp.route('/favorites/<parking_id>', methods=['DELETE'])
@jwt_required()
def remove_favorite(parking_id):
    """取消收藏"""
    try:
        current_user_id = int(get_jwt_identity())

        favorite = Favorite.query.filter_by(
            user_id=current_user_id,
            parking_id=parking_id
        ).first()

        if not favorite:
            return jsonify({
                'success': False,
                'message': '未收藏该车位'
            }), 404

        # 更新车位收藏数
        parking = Parking.query.get(parking_id)
        if parking and parking.favorite_count > 0:
            parking.favorite_count -= 1

        db.session.delete(favorite)
        db.session.commit()

        return jsonify({
            'success': True,
            'message': '取消收藏成功'
        })

    except Exception as e:
        db.session.rollback()
        current_app.logger.error(f'取消收藏错误: {str(e)}')
        return jsonify({
            'success': False,
            'message': '取消收藏失败'
        }), 500

@parking_bp.route('/favorites', methods=['GET'])
@jwt_required()
def get_user_favorites():
    """获取用户收藏列表"""
    try:
        current_user_id = int(get_jwt_identity())
        page = request.args.get('page', 1, type=int)
        per_page = request.args.get('per_page', 20, type=int)

        pagination = Favorite.query.filter_by(user_id=current_user_id)\
            .order_by(Favorite.created_at.desc())\
            .paginate(page=page, per_page=per_page, error_out=False)

        favorites = [favorite.to_dict() for favorite in pagination.items]

        return jsonify({
            'success': True,
            'data': {
                'favorites': favorites,
                'pagination': {
                    'page': page,
                    'per_page': per_page,
                    'total': pagination.total,
                    'pages': pagination.pages,
                    'has_prev': pagination.has_prev,
                    'has_next': pagination.has_next
                }
            }
        })

    except Exception as e:
        current_app.logger.error(f'获取收藏列表错误: {str(e)}')
        return jsonify({
            'success': False,
            'message': '获取收藏列表失败'
        }), 500

