# -*- coding: utf-8 -*-
"""
仪表板API路由
"""

from flask import Blueprint, jsonify, request, current_app
from flask_jwt_extended import jwt_required, get_jwt
from datetime import datetime, timedelta
from sqlalchemy import func, and_, or_, case
from models import User, Parking, Favorite, Purchase
from extensions import db
from functools import wraps

dashboard_bp = Blueprint('dashboard', __name__)

def admin_required(f):
    """管理员权限装饰器"""
    @wraps(f)
    @jwt_required()
    def decorated_function(*args, **kwargs):
        claims = get_jwt()
        if claims.get('user_type') != 'admin':
            return jsonify({
                'success': False,
                'message': '需要管理员权限'
            }), 403
        return f(*args, **kwargs)
    return decorated_function

@dashboard_bp.route('/user-growth', methods=['GET'])
@admin_required
def get_user_growth_trend():
    """获取用户增长趋势"""
    try:
        # 获取period参数
        period = request.args.get('period', '7d')
        
        # 根据period计算日期范围
        if period == '7d':
            days = 7
        elif period == '30d':
            days = 30
        elif period == '90d':
            days = 90
        else:
            days = 7
        
        end_date = datetime.utcnow().date()
        start_date = end_date - timedelta(days=days-1)
        
        # 查询每日用户注册数
        daily_users = db.session.query(
            func.date(User.created_at).label('date'),
            func.count(User.id).label('count')
        ).filter(
            and_(
                func.date(User.created_at) >= start_date,
                func.date(User.created_at) <= end_date
            )
        ).group_by(func.date(User.created_at)).all()
        
        # 构建完整的日期序列
        data = []
        current_date = start_date
        user_data_dict = {str(date): count for date, count in daily_users}
        
        while current_date <= end_date:
            date_str = str(current_date)
            data.append({
                'date': date_str,
                'count': user_data_dict.get(date_str, 0)
            })
            current_date += timedelta(days=1)
        
        return jsonify({
            'success': True,
            'data': data
        })
        
    except Exception as e:
        current_app.logger.error(f'获取用户增长趋势错误: {str(e)}')
        return jsonify({
            'success': False,
            'message': '获取用户增长趋势失败'
        }), 500

@dashboard_bp.route('/sales-trend', methods=['GET'])
@admin_required
def get_sales_trend():
    """获取销售趋势"""
    try:
        # 获取period参数
        period = request.args.get('period', '7d')
        
        # 根据period计算日期范围
        if period == '7d':
            days = 7
        elif period == '30d':
            days = 30
        elif period == '90d':
            days = 90
        else:
            days = 7
        
        end_date = datetime.utcnow().date()
        start_date = end_date - timedelta(days=days-1)
        
        # 查询每日销售数
        daily_sales = db.session.query(
            func.date(Purchase.created_at).label('date'),
            func.count(Purchase.id).label('count')
        ).filter(
            and_(
                func.date(Purchase.created_at) >= start_date,
                func.date(Purchase.created_at) <= end_date
            )
        ).group_by(func.date(Purchase.created_at)).all()
        
        # 构建完整的日期序列
        data = []
        current_date = start_date
        sales_data_dict = {str(date): count for date, count in daily_sales}
        
        while current_date <= end_date:
            date_str = str(current_date)
            data.append({
                'date': date_str,
                'count': sales_data_dict.get(date_str, 0)
            })
            current_date += timedelta(days=1)
        
        return jsonify({
            'success': True,
            'data': data
        })
        
    except Exception as e:
        current_app.logger.error(f'获取销售趋势错误: {str(e)}')
        return jsonify({
            'success': False,
            'message': '获取销售趋势失败'
        }), 500

@dashboard_bp.route('/parking-distribution', methods=['GET'])
@admin_required
def get_parking_status_distribution():
    """获取车位状态分布"""
    try:
        # 查询各状态车位数量
        status_counts = db.session.query(
            Parking.status,
            func.count(Parking.id).label('count')
        ).group_by(Parking.status).all()
        
        data = []
        status_names = {
            'available': '可售',
            'sold': '已售',
            'unavailable': '不可售'
        }
        
        for status, count in status_counts:
            data.append({
                'name': status_names.get(status, status),
                'value': count,
                'status': status
            })
        
        return jsonify({
            'success': True,
            'data': data
        })
        
    except Exception as e:
        current_app.logger.error(f'获取车位状态分布错误: {str(e)}')
        return jsonify({
            'success': False,
            'message': '获取车位状态分布失败'
        }), 500

@dashboard_bp.route('/floor-sales', methods=['GET'])
@admin_required
def get_floor_sales():
    """获取楼层销售情况"""
    try:
        # 查询各楼层销售情况
        floor_stats = db.session.query(
            Parking.floor,
            func.count(Parking.id).label('total'),
            func.sum(case((Parking.status == 'sold', 1), else_=0)).label('sold')
        ).group_by(Parking.floor).order_by(Parking.floor).all()
        
        data = []
        for floor, total, sold in floor_stats:
            sold_count = sold or 0
            data.append({
                'floor': f'B{floor}' if floor < 0 else f'{floor}F',
                'total': total,
                'sold': sold_count,
                'available': total - sold_count,
                'sold_rate': round(sold_count / total * 100, 2) if total > 0 else 0
            })
        
        return jsonify({
            'success': True,
            'data': data
        })
        
    except Exception as e:
        current_app.logger.error(f'获取楼层销售情况错误: {str(e)}')
        return jsonify({
            'success': False,
            'message': '获取楼层销售情况失败'
        }), 500

@dashboard_bp.route('/hot-parkings', methods=['GET'])
@admin_required
def get_hot_parkings():
    """获取热门车位"""
    try:
        limit = request.args.get('limit', 5, type=int)
        
        # 查询收藏数最多的车位
        hot_parkings = db.session.query(
            Parking,
            func.count(Favorite.id).label('favorite_count')
        ).outerjoin(Favorite).group_by(Parking.id)\
         .order_by(func.count(Favorite.id).desc())\
         .limit(limit).all()
        
        data = []
        for parking, favorite_count in hot_parkings:
            parking_dict = parking.to_dict()
            parking_dict['favorite_count'] = favorite_count
            data.append(parking_dict)
        
        return jsonify({
            'success': True,
            'data': data
        })
        
    except Exception as e:
        current_app.logger.error(f'获取热门车位错误: {str(e)}')
        return jsonify({
            'success': False,
            'message': '获取热门车位失败'
        }), 500

@dashboard_bp.route('/recent-activities', methods=['GET'])
@admin_required
def get_recent_activities():
    """获取最近活动"""
    try:
        limit = request.args.get('limit', 10, type=int)
        
        # 获取最近的认购记录
        recent_purchases = Purchase.query.order_by(Purchase.created_at.desc()).limit(limit).all()
        
        data = []
        for purchase in recent_purchases:
            data.append({
                'id': purchase.id,
                'type': 'purchase',
                'user_name': purchase.user.name if purchase.user else '未知用户',
                'parking_number': purchase.parking.number if purchase.parking else '未知车位',
                'time': purchase.created_at.isoformat() if purchase.created_at else None,
                'description': f'{purchase.user.name if purchase.user else "未知用户"} 认购了车位 {purchase.parking.number if purchase.parking else "未知车位"}'
            })
        
        return jsonify({
            'success': True,
            'data': data
        })
        
    except Exception as e:
        current_app.logger.error(f'获取最近活动错误: {str(e)}')
        return jsonify({
            'success': False,
            'message': '获取最近活动失败'
        }), 500

@dashboard_bp.route('/stats', methods=['GET'])
@admin_required
def get_dashboard_stats():
    """获取仪表板统计数据"""
    try:
        # 用户统计
        total_users = User.query.count()
        today_users = User.query.filter(
            func.date(User.created_at) == datetime.utcnow().date()
        ).count()
        
        # 车位统计
        total_parkings = Parking.query.count()
        available_parkings = Parking.query.filter_by(status='available').count()
        sold_parkings = Parking.query.filter_by(status='sold').count()
        
        # 收藏统计
        total_favorites = Favorite.query.count()
        today_favorites = Favorite.query.filter(
            func.date(Favorite.created_at) == datetime.utcnow().date()
        ).count()
        
        # 认购统计
        total_purchases = Purchase.query.count()
        today_purchases = Purchase.query.filter(
            func.date(Purchase.created_at) == datetime.utcnow().date()
        ).count()
        
        return jsonify({
            'success': True,
            'data': {
                'total_users': total_users,
                'today_users': today_users,
                'total_parkings': total_parkings,
                'available_parkings': available_parkings,
                'sold_parkings': sold_parkings,
                'sold_rate': round(sold_parkings / total_parkings * 100, 2) if total_parkings > 0 else 0,
                'total_favorites': total_favorites,
                'today_favorites': today_favorites,
                'total_purchases': total_purchases,
                'today_purchases': today_purchases
            }
        })
        
    except Exception as e:
        current_app.logger.error(f'获取仪表板统计数据错误: {str(e)}')
        return jsonify({
            'success': False,
            'message': '获取仪表板统计数据失败'
        }), 500