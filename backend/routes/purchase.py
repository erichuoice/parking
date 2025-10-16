# -*- coding: utf-8 -*-
"""
认购相关API
"""

from flask import Blueprint, request, jsonify, current_app
from flask_jwt_extended import jwt_required, get_jwt_identity
from extensions import db
from models import User, Parking, Purchase, Favorite
from datetime import datetime
from sqlalchemy.exc import IntegrityError

purchase_bp = Blueprint('purchase', __name__)

@purchase_bp.route('/', methods=['POST'])
@purchase_bp.route('', methods=['POST'])
@jwt_required()
def create_purchase():
    """创建认购记录"""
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

            # 检查用户是否已有有效的认购（非取消状态）
            existing_purchase = Purchase.query.filter_by(
                user_id=current_user_id,
                status='confirmed'
            ).first()

            if existing_purchase:
                # 获取现有认购的详细信息
                existing_data = existing_purchase.to_dict()
                return jsonify({
                    'success': False,
                    'message': '您已认购其他车位',
                    'data': {
                        'existing_purchase': existing_data
                    }
                }), 400

            # 创建认购记录
            purchase = Purchase(
                user_id=current_user_id,
                parking_id=parking_id,
                status='confirmed',
                purchase_time=datetime.utcnow()
            )

            # 更新车位状态为已认购
            parking.status = 'reserved'

            db.session.add(purchase)
            db.session.commit()

        # 广播车位状态变化（WebSocket）
        from app import socketio
        socketio.emit('parking_status_change', {
            'parking_id': parking_id,
            'status': 'reserved',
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

@purchase_bp.route('/', methods=['GET'])
@purchase_bp.route('', methods=['GET'])
@jwt_required()
def get_purchases():
    """获取用户认购记录列表"""
    try:
        current_user_id = int(get_jwt_identity())
        page = request.args.get('page', 1, type=int)
        per_page = request.args.get('per_page', 20, type=int)

        # 获取筛选条件
        status_filter = request.args.get('status')

        # 构建查询
        query = Purchase.query.filter_by(user_id=current_user_id)

        # 只有当status_filter不为空且不为'undefined'时才添加筛选条件
        if status_filter and status_filter != 'undefined':
            query = query.filter_by(status=status_filter)

        pagination = query.order_by(Purchase.created_at.desc())\
            .paginate(page=page, per_page=per_page, error_out=False)

        purchases = [purchase.to_dict() for purchase in pagination.items]

        # 获取总统计（不受筛选条件影响）
        all_purchases = Purchase.query.filter_by(user_id=current_user_id).all()
        stats = {
            'total': len(all_purchases),
            'confirmed': len([p for p in all_purchases if p.status == 'confirmed']),
            'cancelled': len([p for p in all_purchases if p.status == 'cancelled']),
            'pending': len([p for p in all_purchases if p.status == 'pending'])
        }

        return jsonify({
            'success': True,
            'data': {
                'purchases': purchases,
                'stats': stats,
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
        current_app.logger.error(f'获取认购记录错误: {str(e)}')
        return jsonify({
            'success': False,
            'message': '获取认购记录失败'
        }), 500

@purchase_bp.route('/<int:purchase_id>', methods=['GET'])
@jwt_required()
def get_purchase_detail(purchase_id):
    """获取认购记录详情"""
    try:
        current_user_id = int(get_jwt_identity())

        purchase = Purchase.query.filter_by(
            id=purchase_id,
            user_id=current_user_id
        ).first()

        if not purchase:
            return jsonify({
                'success': False,
                'message': '认购记录不存在'
            }), 404

        return jsonify({
            'success': True,
            'data': purchase.to_dict()
        })

    except Exception as e:
        current_app.logger.error(f'获取认购详情错误: {str(e)}')
        return jsonify({
            'success': False,
            'message': '获取认购详情失败'
        }), 500

@purchase_bp.route('/<int:purchase_id>', methods=['PUT'])
@jwt_required()
def update_purchase(purchase_id):
    """更新认购状态"""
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

@purchase_bp.route('/<int:purchase_id>/confirm', methods=['POST'])
@jwt_required()
def confirm_purchase(purchase_id):
    """确认认购"""
    try:
        current_user_id = int(get_jwt_identity())

        purchase = Purchase.query.filter_by(
            id=purchase_id,
            user_id=current_user_id
        ).first()

        if not purchase:
            return jsonify({
                'success': False,
                'message': '认购记录不存在'
            }), 404

        if purchase.status != 'pending':
            return jsonify({
                'success': False,
                'message': '只能确认待确认的认购'
            }), 400

        purchase.status = 'confirmed'
        purchase.confirm_time = datetime.utcnow()
        db.session.commit()

        return jsonify({
            'success': True,
            'message': '确认成功',
            'data': purchase.to_dict()
        })

    except Exception as e:
        db.session.rollback()
        current_app.logger.error(f'确认认购错误: {str(e)}')
        return jsonify({
            'success': False,
            'message': '确认失败'
        }), 500

@purchase_bp.route('/<int:purchase_id>/pay', methods=['POST'])
@jwt_required()
def pay_purchase(purchase_id):
    """支付认购"""
    try:
        current_user_id = int(get_jwt_identity())
        data = request.get_json()

        purchase = Purchase.query.filter_by(
            id=purchase_id,
            user_id=current_user_id
        ).first()

        if not purchase:
            return jsonify({
                'success': False,
                'message': '认购记录不存在'
            }), 404

        if purchase.status != 'confirmed':
            return jsonify({
                'success': False,
                'message': '只能支付已确认的认购'
            }), 400

        # 这里应该集成实际的支付逻辑
        # 目前只是模拟支付成功
        purchase.status = 'paid'
        purchase.pay_time = datetime.utcnow()
        db.session.commit()

        return jsonify({
            'success': True,
            'message': '支付成功',
            'data': purchase.to_dict()
        })

    except Exception as e:
        db.session.rollback()
        current_app.logger.error(f'支付认购错误: {str(e)}')
        return jsonify({
            'success': False,
            'message': '支付失败'
        }), 500