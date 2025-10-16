# -*- coding: utf-8 -*-
"""
系统相关API
"""

from flask import Blueprint, jsonify, current_app
from flask_jwt_extended import jwt_required, get_jwt_identity
from extensions import db
from models import SystemSetting, User, Parking, Purchase, Favorite
from datetime import datetime
from sqlalchemy import func

system_bp = Blueprint('system', __name__)

@system_bp.route('/settings', methods=['GET'])
def get_system_settings():
    """获取公开的系统设置"""
    try:
        # 只返回公开的系统设置（排除敏感信息）
        public_settings = [
            'sale_status', 'sale_start_time', 'preview_start_time',
            'purchase_timeout', 'max_favorites', 'contact_phone',
            'contact_address'
        ]

        settings = SystemSetting.query.filter(
            SystemSetting.key.in_(public_settings)
        ).all()

        settings_dict = {}
        for setting in settings:
            settings_dict[setting.key] = setting.value

        return jsonify({
            'success': True,
            'data': settings_dict
        })

    except Exception as e:
        current_app.logger.error(f'获取系统设置错误: {str(e)}')
        return jsonify({
            'success': False,
            'message': '获取系统设置失败'
        }), 500

@system_bp.route('/time', methods=['GET'])
def get_system_time():
    """获取系统时间"""
    try:
        return jsonify({
            'success': True,
            'data': {
                'server_time': datetime.utcnow().isoformat(),
                'timestamp': int(datetime.utcnow().timestamp())
            }
        })
    except Exception as e:
        current_app.logger.error(f'获取系统时间错误: {str(e)}')
        return jsonify({
            'success': False,
            'message': '获取系统时间失败'
        }), 500

@system_bp.route('/stats', methods=['GET'])
def get_system_stats():
    """获取系统统计信息"""
    try:
        # 车位统计
        total_parkings = Parking.query.count()
        available_parkings = Parking.query.filter_by(status='available').count()
        sold_parkings = Parking.query.filter_by(status='sold').count()

        # 用户统计
        total_users = User.query.count()

        # 收藏统计
        total_favorites = Favorite.query.count()

        # 认购统计
        total_purchases = Purchase.query.count()

        return jsonify({
            'success': True,
            'data': {
                'parking': {
                    'total': total_parkings,
                    'available': available_parkings,
                    'sold': sold_parkings,
                    'sold_rate': round(sold_parkings / total_parkings * 100, 2) if total_parkings > 0 else 0
                },
                'user': {
                    'total': total_users
                },
                'favorite': {
                    'total': total_favorites
                },
                'purchase': {
                    'total': total_purchases
                }
            }
        })
    except Exception as e:
        current_app.logger.error(f'获取系统统计错误: {str(e)}')
        return jsonify({
            'success': False,
            'message': '获取系统统计失败'
        }), 500

@system_bp.route('/notices', methods=['GET'])
def get_system_notices():
    """获取系统公告信息"""
    try:
        # 这里可以返回一些系统公告信息
        # 目前返回一些基本的公告信息
        notices = [
            {
                'id': 1,
                'title': '欢迎使用恒兆公馆车位开盘小程序',
                'content': '请仔细阅读认购须知，如有疑问请联系客服',
                'type': 'info',
                'created_at': datetime.utcnow().isoformat()
            }
        ]

        return jsonify({
            'success': True,
            'data': notices
        })
    except Exception as e:
        current_app.logger.error(f'获取系统公告错误: {str(e)}')
        return jsonify({
            'success': False,
            'message': '获取系统公告失败'
        }), 500