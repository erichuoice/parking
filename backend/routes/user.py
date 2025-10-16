# -*- coding: utf-8 -*-
"""
用户相关API
"""

from flask import Blueprint, request, jsonify, current_app
from flask_jwt_extended import jwt_required, get_jwt_identity
from extensions import db
from models import User, Parking, Purchase, Favorite

user_bp = Blueprint('user', __name__)

@user_bp.route('/profile', methods=['GET'])
@jwt_required()
def get_profile():
    """获取用户个人信息"""
    try:
        current_user_id = int(get_jwt_identity())
        user = User.query.get(current_user_id)

        if not user:
            return jsonify({
                'success': False,
                'message': '用户不存在'
            }), 404

        return jsonify({
            'success': True,
            'data': user.to_dict()
        })

    except Exception as e:
        current_app.logger.error(f'获取用户信息错误: {str(e)}')
        return jsonify({
            'success': False,
            'message': '获取用户信息失败'
        }), 500

@user_bp.route('/profile', methods=['PUT'])
@jwt_required()
def update_profile():
    """更新用户个人信息"""
    try:
        current_user_id = int(get_jwt_identity())
        data = request.get_json()
        user = User.query.get(current_user_id)

        if not user:
            return jsonify({
                'success': False,
                'message': '用户不存在'
            }), 404

        # 更新允许修改的字段
        if 'name' in data:
            user.name = data['name']

        db.session.commit()

        return jsonify({
            'success': True,
            'message': '更新成功',
            'data': user.to_dict()
        })

    except Exception as e:
        db.session.rollback()
        current_app.logger.error(f'更新用户信息错误: {str(e)}')
        return jsonify({
            'success': False,
            'message': '更新失败'
        }), 500

@user_bp.route('/stats', methods=['GET'])
@jwt_required()
def get_user_stats():
    """获取用户统计信息"""
    try:
        current_user_id = int(get_jwt_identity())

        # 获取用户认购统计
        purchases = Purchase.query.filter_by(user_id=current_user_id).all()
        purchase_stats = {
            'total': len(purchases),
            'confirmed': len([p for p in purchases if p.status == 'confirmed']),
            'cancelled': len([p for p in purchases if p.status == 'cancelled']),
            'pending': len([p for p in purchases if p.status == 'pending'])
        }

        # 获取用户收藏统计
        favorites = Favorite.query.filter_by(user_id=current_user_id).all()
        favorite_stats = {
            'total': len(favorites),
            'available': len([f for f in favorites if f.parking and f.parking.status == 'available']),
            'sold': len([f for f in favorites if f.parking and f.parking.status == 'sold'])
        }

        # 获取最近一次认购信息
        recent_purchase = None
        if purchases:
            recent_purchase = max(purchases, key=lambda p: p.created_at).to_dict()

        return jsonify({
            'success': True,
            'data': {
                'purchases': purchase_stats,
                'favorites': favorite_stats,
                'recent_purchase': recent_purchase,
                'has_active_purchase': purchase_stats['confirmed'] > 0
            }
        })

    except Exception as e:
        current_app.logger.error(f'获取用户统计错误: {str(e)}')
        return jsonify({
            'success': False,
            'message': '获取统计信息失败'
        }), 500

@user_bp.route('/favorites', methods=['GET'])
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