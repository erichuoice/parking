# -*- coding: utf-8 -*-
"""
恒兆公馆车位开盘小程序 - 车位相关API
"""

from flask import Blueprint, request, jsonify, current_app
from flask_jwt_extended import jwt_required, get_jwt_identity, get_jwt
from extensions import db
from models import User, Parking, Favorite, Purchase
from datetime import datetime
from sqlalchemy import and_, or_
from sqlalchemy.exc import IntegrityError

parking_bp = Blueprint('parking', __name__)

@parking_bp.route('/list', methods=['GET'])
def get_parking_list():
    """获取车位列表"""
    try:
        floor = request.args.get('floor', type=int)
        status = request.args.get('status')
        page = request.args.get('page', 1, type=int)
        per_page = request.args.get('per_page', 50, type=int)
        
        # 构建查询条件
        query = Parking.query
        
        if floor is not None:
            query = query.filter(Parking.floor == floor)
        
        if status:
            query = query.filter(Parking.status == status)
        
        # 分页查询
        pagination = query.paginate(
            page=page, per_page=per_page, error_out=False
        )
        
        parkings = [parking.to_dict() for parking in pagination.items]
        
        # 统计信息
        total_count = Parking.query.count()
        available_count = Parking.query.filter_by(status='available').count()
        sold_count = Parking.query.filter_by(status='sold').count()
        unavailable_count = Parking.query.filter_by(status='unavailable').count()
        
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
                },
                'statistics': {
                    'total': total_count,
                    'available': available_count,
                    'sold': sold_count,
                    'unavailable': unavailable_count
                }
            }
        })
        
    except Exception as e:
        current_app.logger.error(f'获取车位列表错误: {str(e)}')
        return jsonify({
            'success': False,
            'message': '获取车位列表失败'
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

@parking_bp.route('/purchase', methods=['POST'])
@jwt_required()
def purchase_parking():
    """认购车位"""
    try:
        current_user_id = int(get_jwt_identity())
        data = request.get_json()
        parking_id = data.get('parking_id')
        confirm = data.get('confirm', False)
        
        if not parking_id:
            return jsonify({
                'success': False,
                'message': '车位ID不能为空'
            }), 400
        
        if not confirm:
            return jsonify({
                'success': False,
                'message': '请确认认购'
            }), 400
        
        # 使用事务确保数据一致性
        with db.session.begin():
            # 检查车位是否可用
            parking = Parking.query.filter_by(
                id=parking_id,
                status='available'
            ).with_for_update().first()
            
            if not parking:
                return jsonify({
                    'success': False,
                    'message': '车位不可用或已被认购'
                }), 400
            
            # 检查用户是否已有认购
            existing_purchase = Purchase.query.filter_by(
                user_id=current_user_id
            ).first()
            
            if existing_purchase:
                return jsonify({
                    'success': False,
                    'message': '您已认购其他车位'
                }), 400
            
            # 创建认购记录
            purchase = Purchase(
                user_id=current_user_id,
                parking_id=parking_id,
                status='confirmed',
                purchase_time=datetime.utcnow()
            )
            
            # 更新车位状态
            parking.status = 'sold'
            
            db.session.add(purchase)
            db.session.commit()
        
        # 广播车位状态变化（WebSocket）
        from app import socketio
        socketio.emit('parking_status_change', {
            'parking_id': parking_id,
            'status': 'sold',
            'floor': parking.floor
        }, room=f'parking_{parking.floor}')
        
        return jsonify({
            'success': True,
            'message': '认购成功',
            'data': purchase.to_dict()
        })
        
    except IntegrityError as e:
        db.session.rollback()
        current_app.logger.error(f'认购车位完整性错误: {str(e)}')
        return jsonify({
            'success': False,
            'message': '认购失败，车位可能已被他人认购'
        }), 400
    except Exception as e:
        db.session.rollback()
        current_app.logger.error(f'认购车位错误: {str(e)}')
        return jsonify({
            'success': False,
            'message': '认购失败，请重试'
        }), 500

@parking_bp.route('/purchases', methods=['GET'])
@jwt_required()
def get_user_purchases():
    """获取用户认购记录"""
    try:
        current_user_id = int(get_jwt_identity())
        
        purchases = Purchase.query.filter_by(user_id=current_user_id)\
            .order_by(Purchase.created_at.desc()).all()
        
        return jsonify({
            'success': True,
            'data': [purchase.to_dict() for purchase in purchases]
        })
        
    except Exception as e:
        current_app.logger.error(f'获取认购记录错误: {str(e)}')
        return jsonify({
            'success': False,
            'message': '获取认购记录失败'
        }), 500

@parking_bp.route('/purchases/<int:purchase_id>', methods=['PUT'])
@jwt_required()
def update_purchase(purchase_id):
    """更新认购状态（取消认购）"""
    try:
        current_user_id = int(get_jwt_identity())
        data = request.get_json()
        status = data.get('status')
        
        if status not in ['confirmed', 'cancelled']:
            return jsonify({
                'success': False,
                'message': '无效的状态'
            }), 400
        
        purchase = Purchase.query.filter_by(
            id=purchase_id,
            user_id=current_user_id
        ).first()
        
        if not purchase:
            return jsonify({
                'success': False,
                'message': '认购记录不存在'
            }), 404
        
        # 如果是取消认购，需要释放车位
        if status == 'cancelled' and purchase.status == 'confirmed':
            parking = Parking.query.get(purchase.parking_id)
            if parking:
                parking.status = 'available'
        
        purchase.status = status
        db.session.commit()
        
        # 广播车位状态变化
        if status == 'cancelled':
            from app import socketio
            parking = Parking.query.get(purchase.parking_id)
            if parking:
                socketio.emit('parking_status_change', {
                    'parking_id': purchase.parking_id,
                    'status': 'available',
                    'floor': parking.floor
                }, room=f'parking_{parking.floor}')
        
        return jsonify({
            'success': True,
            'message': '更新成功',
            'data': purchase.to_dict()
        })
        
    except Exception as e:
        db.session.rollback()
        current_app.logger.error(f'更新认购状态错误: {str(e)}')
        return jsonify({
            'success': False,
            'message': '更新失败'
        }), 500