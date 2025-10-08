# -*- coding: utf-8 -*-
"""
恒兆公馆车位开盘小程序 - 管理员相关API
"""

from flask import Blueprint, request, jsonify, current_app
from flask_jwt_extended import jwt_required, get_jwt_identity, get_jwt
from extensions import db
from models import User, Parking, Favorite, Purchase, Admin, SystemSetting, AdminLog
from datetime import datetime
from sqlalchemy import and_, or_, func, case
from functools import wraps
import json

admin_bp = Blueprint('admin', __name__)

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

def log_admin_action(action, data=None):
    """记录管理员操作日志"""
    try:
        admin_id = get_jwt_identity()
        ip_address = request.environ.get('HTTP_X_FORWARDED_FOR', request.remote_addr)
        
        log = AdminLog(
            user_id=admin_id,
            action=action,
            data=json.dumps(data) if data else None,
            ip_address=ip_address
        )
        db.session.add(log)
        db.session.commit()
    except Exception as e:
        current_app.logger.error(f'记录管理员日志错误: {str(e)}')

@admin_bp.route('/dashboard', methods=['GET'])
@admin_required
def get_dashboard_data():
    """获取仪表板数据"""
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
        unavailable_parkings = Parking.query.filter_by(status='unavailable').count()
        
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
        
        # 楼层统计
        floor_stats = db.session.query(
            Parking.floor,
            func.count(Parking.id).label('total'),
            func.sum(case((Parking.status == 'available', 1), else_=0)).label('available'),
            func.sum(case((Parking.status == 'sold', 1), else_=0)).label('sold')
        ).group_by(Parking.floor).all()
        
        floor_data = []
        for floor, total, available, sold in floor_stats:
            floor_data.append({
                'floor': floor,
                'total': total,
                'available': available or 0,
                'sold': sold or 0,
                'sold_rate': round((sold or 0) / total * 100, 2) if total > 0 else 0
            })
        
        # 最近活动
        recent_purchases = Purchase.query.order_by(Purchase.created_at.desc()).limit(10).all()
        recent_activities = []
        for purchase in recent_purchases:
            recent_activities.append({
                'type': 'purchase',
                'user_name': purchase.user.name if purchase.user else '未知用户',
                'parking_number': purchase.parking.number if purchase.parking else '未知车位',
                'time': purchase.created_at.isoformat() if purchase.created_at else None
            })
        
        return jsonify({
            'success': True,
            'data': {
                'user_stats': {
                    'total': total_users,
                    'today': today_users
                },
                'parking_stats': {
                    'total': total_parkings,
                    'available': available_parkings,
                    'sold': sold_parkings,
                    'unavailable': unavailable_parkings,
                    'sold_rate': round(sold_parkings / total_parkings * 100, 2) if total_parkings > 0 else 0
                },
                'favorite_stats': {
                    'total': total_favorites,
                    'today': today_favorites
                },
                'purchase_stats': {
                    'total': total_purchases,
                    'today': today_purchases
                },
                'floor_stats': floor_data,
                'recent_activities': recent_activities
            }
        })
        
    except Exception as e:
        current_app.logger.error(f'获取仪表板数据错误: {str(e)}')
        return jsonify({
            'success': False,
            'message': '获取仪表板数据失败'
        }), 500

@admin_bp.route('/users', methods=['GET'])
@admin_required
def get_users():
    """获取用户列表"""
    try:
        page = request.args.get('page', 1, type=int)
        per_page = request.args.get('per_page', 20, type=int)
        search = request.args.get('search', '')
        
        query = User.query
        
        if search:
            query = query.filter(
                or_(
                    User.name.contains(search),
                    User.phone.contains(search),
                    User.id_card.contains(search)
                )
            )
        
        pagination = query.order_by(User.created_at.desc())\
            .paginate(page=page, per_page=per_page, error_out=False)
        
        users_data = []
        for user in pagination.items:
            user_dict = user.to_dict()
            # 添加统计信息
            user_dict['favorite_count'] = Favorite.query.filter_by(user_id=user.id).count()
            user_dict['purchase_count'] = Purchase.query.filter_by(user_id=user.id).count()
            users_data.append(user_dict)
        
        return jsonify({
            'success': True,
            'data': users_data,
            'total': pagination.total,
            'page': page,
            'per_page': per_page
        })
        
    except Exception as e:
        current_app.logger.error(f'获取用户列表错误: {str(e)}')
        return jsonify({
            'success': False,
            'message': '获取用户列表失败'
        }), 500

@admin_bp.route('/users/<int:user_id>', methods=['GET'])
@admin_required
def get_user_detail(user_id):
    """获取用户详情"""
    try:
        user = User.query.get(user_id)
        if not user:
            return jsonify({
                'success': False,
                'message': '用户不存在'
            }), 404
        
        user_dict = user.to_dict()
        
        # 获取用户收藏
        favorites = Favorite.query.filter_by(user_id=user_id).all()
        user_dict['favorites'] = [fav.to_dict() for fav in favorites]
        
        # 获取用户认购
        purchases = Purchase.query.filter_by(user_id=user_id).all()
        user_dict['purchases'] = [purchase.to_dict() for purchase in purchases]
        
        return jsonify({
            'success': True,
            'data': user_dict
        })
        
    except Exception as e:
        current_app.logger.error(f'获取用户详情错误: {str(e)}')
        return jsonify({
            'success': False,
            'message': '获取用户详情失败'
        }), 500

@admin_bp.route('/parkings', methods=['GET'])
@admin_bp.route('/parking', methods=['GET'])  # 添加单数路由以匹配前端调用
@admin_required
def get_admin_parkings():
    """管理员获取车位列表"""
    try:
        page = request.args.get('page', 1, type=int)
        per_page = request.args.get('per_page', 50, type=int)
        floor = request.args.get('floor', type=int)
        status = request.args.get('status')
        search = request.args.get('search', '')
        
        query = Parking.query
        
        if floor is not None:
            query = query.filter(Parking.floor == floor)
        
        if status:
            query = query.filter(Parking.status == status)
        
        if search:
            query = query.filter(
                or_(
                    Parking.number.contains(search),
                    Parking.id.contains(search)
                )
            )
        
        pagination = query.order_by(Parking.floor.desc(), Parking.number)\
            .paginate(page=page, per_page=per_page, error_out=False)
        
        parkings_data = []
        for parking in pagination.items:
            parking_dict = parking.to_dict()
            
            # 添加认购信息
            purchase = Purchase.query.filter_by(parking_id=parking.id).first()
            if purchase:
                parking_dict['purchase_info'] = {
                    'user_name': purchase.user.name if purchase.user else '未知用户',
                    'user_phone': purchase.user.phone if purchase.user else '未知手机',
                    'purchase_time': purchase.purchase_time.isoformat() if purchase.purchase_time else None
                }
            
            parkings_data.append(parking_dict)
        
        return jsonify({
            'success': True,
            'data': parkings_data,
            'total': pagination.total,
            'page': page,
            'per_page': per_page
        })
        
    except Exception as e:
        current_app.logger.error(f'管理员获取车位列表错误: {str(e)}')
        return jsonify({
            'success': False,
            'message': '获取车位列表失败'
        }), 500

@admin_bp.route('/parking', methods=['POST'])
@admin_required
def create_parking():
    """新增车位"""
    try:
        data = request.get_json()
        if not data:
            return jsonify({'success': False, 'message': '参数不能为空'}), 400

        # 必填字段校验
        required_fields = ['number', 'floor', 'price', 'status']
        for f in required_fields:
            if f not in data:
                return jsonify({'success': False, 'message': f'缺少字段 {f}'}), 400

        # 重复编号校验
        if Parking.query.filter_by(number=data['number']).first():
            return jsonify({'success': False, 'message': '车位编号已存在'}), 400

        # 生成车位ID（使用楼层+编号的格式）
        parking_id = f"{data['floor']}{data['number']}"

        # 可选字段赋默认值
        is_reserved = data.get('is_reserved', False)

        parking = Parking(
            id          = parking_id,
            number      = data['number'],
            floor       = data['floor'],
            price       = data['price'],
            status      = data['status'],
            is_reserved = is_reserved
        )
        db.session.add(parking)
        db.session.commit()

        # 记录管理员操作
        log_admin_action('create_parking', parking.to_dict())

        return jsonify({
            'success': True,
            'message': '新增车位成功',
            'data': parking.to_dict()
        })

    except Exception as e:
        db.session.rollback()
        current_app.logger.error(f'新增车位错误: {str(e)}')
        return jsonify({'success': False, 'message': '新增车位失败'}), 500


@admin_bp.route('/parking/<parking_id>', methods=['GET'])
@admin_required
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
        return jsonify({'success': False, 'message': '获取车位详情失败'}), 500


@admin_bp.route('/parking/<parking_id>', methods=['PUT'])
@admin_required
def update_parking(parking_id):
    """更新车位信息"""
    try:
        data = request.get_json()
        parking = Parking.query.get(parking_id)
        
        if not parking:
            return jsonify({
                'success': False,
                'message': '车位不存在'
            }), 404
        
        # 记录原始状态
        old_status = parking.status
        
        # 更新字段
        if 'status' in data:
            parking.status = data['status']
        if 'price' in data:
            parking.price = data['price']
        if 'is_reserved' in data:
            parking.is_reserved = data['is_reserved']
        
        parking.updated_at = datetime.utcnow()
        db.session.commit()
        
        # 记录管理员操作
        log_admin_action('update_parking', {
            'parking_id': parking_id,
            'old_status': old_status,
            'new_status': parking.status,
            'changes': data
        })
        
        # 如果状态发生变化，广播更新
        if old_status != parking.status:
            from app import socketio
            socketio.emit('parking_status_change', {
                'parking_id': parking_id,
                'status': parking.status,
                'floor': parking.floor
            }, room=f'parking_{parking.floor}')
        
        return jsonify({
            'success': True,
            'message': '更新成功',
            'data': parking.to_dict()
        })
        
    except Exception as e:
        db.session.rollback()
        current_app.logger.error(f'更新车位信息错误: {str(e)}')
        return jsonify({
            'success': False,
            'message': '更新失败'
        }), 500

@admin_bp.route('/parking/<parking_id>', methods=['DELETE'])
@admin_required
def delete_parking(parking_id):
    """删除车位"""
    try:
        parking = Parking.query.get(parking_id)
        
        if not parking:
            return jsonify({
                'success': False,
                'message': '车位不存在'
            }), 404
        
        # 检查是否有相关的收藏或认购记录
        favorite_count = Favorite.query.filter_by(parking_id=parking_id).count()
        purchase_count = Purchase.query.filter_by(parking_id=parking_id).count()
        
        if favorite_count > 0 or purchase_count > 0:
            return jsonify({
                'success': False,
                'message': '该车位存在收藏或认购记录，无法删除'
            }), 400
        
        # 记录管理员操作
        log_admin_action('delete_parking', {
            'parking_id': parking_id,
            'parking_number': parking.number,
            'floor': parking.floor
        })
        
        db.session.delete(parking)
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': '删除成功'
        })
        
    except Exception as e:
        db.session.rollback()
        current_app.logger.error(f'删除车位错误: {str(e)}')
        return jsonify({
            'success': False,
            'message': '删除失败'
        }), 500

@admin_bp.route('/parking/batch/status', methods=['PATCH'])
@admin_required
def batch_update_parking_status():
    """批量更新车位状态"""
    try:
        data = request.get_json()
        parking_ids = data.get('ids', [])
        new_status = data.get('status')
        
        if not parking_ids or not new_status:
            return jsonify({
                'success': False,
                'message': '参数不完整'
            }), 400
        
        # 验证状态值
        valid_statuses = ['available', 'sold', 'reserved', 'unavailable']
        if new_status not in valid_statuses:
            return jsonify({
                'success': False,
                'message': '无效的状态值'
            }), 400
        
        # 批量更新
        updated_count = 0
        for parking_id in parking_ids:
            parking = Parking.query.get(parking_id)
            if parking:
                old_status = parking.status
                parking.status = new_status
                parking.updated_at = datetime.utcnow()
                updated_count += 1
                
                # 广播状态变化
                from app import socketio
                socketio.emit('parking_status_change', {
                    'parking_id': parking_id,
                    'status': new_status,
                    'floor': parking.floor
                }, room=f'parking_{parking.floor}')
        
        db.session.commit()
        
        # 记录管理员操作
        log_admin_action('batch_update_parking_status', {
            'parking_ids': parking_ids,
            'new_status': new_status,
            'updated_count': updated_count
        })
        
        return jsonify({
            'success': True,
            'message': f'成功更新 {updated_count} 个车位状态'
        })
        
    except Exception as e:
        db.session.rollback()
        current_app.logger.error(f'批量更新车位状态错误: {str(e)}')
        return jsonify({
            'success': False,
            'message': '批量更新失败'
        }), 500

@admin_bp.route('/parking/batch/price', methods=['PATCH'])
@admin_required
def batch_update_parking_price():
    """批量更新车位价格"""
    try:
        data = request.get_json()
        parking_ids = data.get('ids', [])
        new_price = data.get('price')
        
        if not parking_ids or new_price is None:
            return jsonify({
                'success': False,
                'message': '参数不完整'
            }), 400
        
        # 验证价格
        if not isinstance(new_price, (int, float)) or new_price < 0:
            return jsonify({
                'success': False,
                'message': '价格必须为非负数'
            }), 400
        
        # 批量更新
        updated_count = 0
        for parking_id in parking_ids:
            parking = Parking.query.get(parking_id)
            if parking:
                parking.price = new_price
                parking.updated_at = datetime.utcnow()
                updated_count += 1
        
        db.session.commit()
        
        # 记录管理员操作
        log_admin_action('batch_update_parking_price', {
            'parking_ids': parking_ids,
            'new_price': new_price,
            'updated_count': updated_count
        })
        
        return jsonify({
            'success': True,
            'message': f'成功更新 {updated_count} 个车位价格'
        })
        
    except Exception as e:
        db.session.rollback()
        current_app.logger.error(f'批量更新车位价格错误: {str(e)}')
        return jsonify({
            'success': False,
            'message': '批量更新失败'
        }), 500

@admin_bp.route('/parking/batch', methods=['DELETE'])
@admin_required
def batch_delete_parking():
    """批量删除车位"""
    try:
        data = request.get_json()
        parking_ids = data.get('ids', [])
        
        if not parking_ids:
            return jsonify({
                'success': False,
                'message': '请选择要删除的车位'
            }), 400
        
        # 检查是否有相关记录
        blocked_parkings = []
        for parking_id in parking_ids:
            favorite_count = Favorite.query.filter_by(parking_id=parking_id).count()
            purchase_count = Purchase.query.filter_by(parking_id=parking_id).count()
            
            if favorite_count > 0 or purchase_count > 0:
                parking = Parking.query.get(parking_id)
                if parking:
                    blocked_parkings.append(parking.number)
        
        if blocked_parkings:
            return jsonify({
                'success': False,
                'message': f'车位 {", ".join(blocked_parkings)} 存在收藏或认购记录，无法删除'
            }), 400
        
        # 批量删除
        deleted_count = 0
        deleted_numbers = []
        for parking_id in parking_ids:
            parking = Parking.query.get(parking_id)
            if parking:
                deleted_numbers.append(parking.number)
                db.session.delete(parking)
                deleted_count += 1
        
        db.session.commit()
        
        # 记录管理员操作
        log_admin_action('batch_delete_parking', {
            'parking_ids': parking_ids,
            'deleted_count': deleted_count,
            'deleted_numbers': deleted_numbers
        })
        
        return jsonify({
            'success': True,
            'message': f'成功删除 {deleted_count} 个车位'
        })
        
    except Exception as e:
        db.session.rollback()
        current_app.logger.error(f'批量删除车位错误: {str(e)}')
        return jsonify({
            'success': False,
            'message': '批量删除失败'
        }), 500

@admin_bp.route('/parking/export', methods=['GET'])
@admin_required
def export_parking():
    """导出车位数据"""
    try:
        import csv
        import io
        from flask import make_response
        
        # 获取查询参数
        floor = request.args.get('floor', type=int)
        status = request.args.get('status')
        min_price = request.args.get('min_price', type=float)
        max_price = request.args.get('max_price', type=float)
        format_type = request.args.get('format', 'csv')
        
        # 构建查询
        query = Parking.query
        
        if floor is not None:
            query = query.filter(Parking.floor == floor)
        if status:
            query = query.filter(Parking.status == status)
        if min_price is not None:
            query = query.filter(Parking.price >= min_price)
        if max_price is not None:
            query = query.filter(Parking.price <= max_price)
        
        parkings = query.order_by(Parking.floor.desc(), Parking.number).all()
        
        if format_type == 'csv':
            # CSV导出
            output = io.StringIO()
            writer = csv.writer(output)
            
            # 写入表头
            writer.writerow(['车位编号', '楼层', '价格', '状态', '是否预留', '收藏数', '创建时间', '更新时间'])
            
            # 写入数据
            for parking in parkings:
                writer.writerow([
                    parking.number,
                    parking.floor,
                    parking.price,
                    parking.status,
                    '是' if parking.is_reserved else '否',
                    parking.favorite_count,
                    parking.created_at.strftime('%Y-%m-%d %H:%M:%S'),
                    parking.updated_at.strftime('%Y-%m-%d %H:%M:%S') if parking.updated_at else ''
                ])
            
            output.seek(0)
            response = make_response(output.getvalue())
            response.headers['Content-Type'] = 'text/csv; charset=utf-8'
            response.headers['Content-Disposition'] = 'attachment; filename=parking_export.csv'
            
            # 记录管理员操作
            log_admin_action('export_parking', {
                'format': format_type,
                'count': len(parkings),
                'filters': {
                    'floor': floor,
                    'status': status,
                    'min_price': min_price,
                    'max_price': max_price
                }
            })
            
            return response
        else:
            return jsonify({
                'success': False,
                'message': '不支持的导出格式'
            }), 400
        
    except Exception as e:
        current_app.logger.error(f'导出车位数据错误: {str(e)}')
        return jsonify({
            'success': False,
            'message': '导出失败'
        }), 500

@admin_bp.route('/parking/import', methods=['POST'])
@admin_required
def import_parking():
    """导入车位数据"""
    try:
        import csv
        import io
        
        if 'file' not in request.files:
            return jsonify({
                'success': False,
                'message': '请选择要导入的文件'
            }), 400
        
        file = request.files['file']
        if file.filename == '':
            return jsonify({
                'success': False,
                'message': '请选择要导入的文件'
            }), 400
        
        if not file.filename.endswith('.csv'):
            return jsonify({
                'success': False,
                'message': '只支持CSV格式文件'
            }), 400
        
        # 读取CSV文件
        stream = io.StringIO(file.stream.read().decode("UTF8"), newline=None)
        csv_input = csv.reader(stream)
        
        # 跳过表头
        next(csv_input, None)
        
        success_count = 0
        error_count = 0
        errors = []
        
        for row_num, row in enumerate(csv_input, start=2):
            try:
                if len(row) < 4:  # 至少需要编号、楼层、价格、状态
                    errors.append(f'第{row_num}行：数据不完整')
                    error_count += 1
                    continue
                
                number = row[0].strip()
                floor = int(row[1])
                price = float(row[2])
                status = row[3].strip()
                is_reserved = row[4].strip() == '是' if len(row) > 4 else False
                
                # 验证数据
                if not number:
                    errors.append(f'第{row_num}行：车位编号不能为空')
                    error_count += 1
                    continue
                
                if status not in ['available', 'sold', 'reserved', 'unavailable']:
                    errors.append(f'第{row_num}行：无效的状态值')
                    error_count += 1
                    continue
                
                # 检查是否已存在
                existing = Parking.query.filter_by(number=number).first()
                if existing:
                    errors.append(f'第{row_num}行：车位编号 {number} 已存在')
                    error_count += 1
                    continue
                
                # 创建车位
                parking = Parking(
                    id=number,
                    number=number,
                    floor=floor,
                    price=price,
                    status=status,
                    is_reserved=is_reserved,
                    favorite_count=0,
                    created_at=datetime.utcnow()
                )
                
                db.session.add(parking)
                success_count += 1
                
            except ValueError as e:
                errors.append(f'第{row_num}行：数据格式错误 - {str(e)}')
                error_count += 1
            except Exception as e:
                errors.append(f'第{row_num}行：处理错误 - {str(e)}')
                error_count += 1
        
        if success_count > 0:
            db.session.commit()
        else:
            db.session.rollback()
        
        # 记录管理员操作
        log_admin_action('import_parking', {
            'filename': file.filename,
            'success_count': success_count,
            'error_count': error_count
        })
        
        return jsonify({
            'success': True,
            'message': f'导入完成：成功 {success_count} 条，失败 {error_count} 条',
            'data': {
                'success_count': success_count,
                'error_count': error_count,
                'errors': errors[:10]  # 只返回前10个错误
            }
        })
        
    except Exception as e:
        db.session.rollback()
        current_app.logger.error(f'导入车位数据错误: {str(e)}')
        return jsonify({
            'success': False,
            'message': '导入失败'
        }), 500

@admin_bp.route('/settings', methods=['GET'])
@admin_required
def get_system_settings():
    """获取系统设置"""
    try:
        settings = SystemSetting.query.all()
        settings_dict = {setting.key: setting.to_dict() for setting in settings}
        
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

@admin_bp.route('/settings', methods=['PUT'])
@admin_required
def update_system_settings():
    """更新系统设置"""
    try:
        data = request.get_json()
        
        for key, value in data.items():
            setting = SystemSetting.query.get(key)
            if setting:
                setting.value = str(value)
                setting.updated_at = datetime.utcnow()
            else:
                setting = SystemSetting(
                    key=key,
                    value=str(value),
                    description=f'系统设置: {key}'
                )
                db.session.add(setting)
        
        db.session.commit()
        
        # 记录管理员操作
        log_admin_action('update_settings', data)
        
        return jsonify({
            'success': True,
            'message': '设置更新成功'
        })
        
    except Exception as e:
        db.session.rollback()
        current_app.logger.error(f'更新系统设置错误: {str(e)}')
        return jsonify({
            'success': False,
            'message': '设置更新失败'
        }), 500

@admin_bp.route('/parking/stats', methods=['GET'])
@admin_required
def get_parking_stats():
    """获取车位统计卡片数据"""
    try:
        total       = Parking.query.count()
        available   = Parking.query.filter_by(status='available').count()
        sold        = Parking.query.filter_by(status='sold').count()
        unavailable = Parking.query.filter_by(status='unavailable').count()
        return jsonify({
            'success': True,
            'data': {
                'total': total,
                'available': available,
                'sold': sold,
                'unavailable': unavailable
            }
        })
    except Exception as e:
        current_app.logger.error(f'获取车位统计错误: {str(e)}')
        return jsonify({'success': False, 'message': '获取统计数据失败'}), 500


@admin_bp.route('/logs', methods=['GET'])
@admin_required
def get_admin_logs():
    """获取管理员操作日志"""
    try:
        page = request.args.get('page', 1, type=int)
        per_page = request.args.get('per_page', 20, type=int)
        action = request.args.get('action')
        
        query = AdminLog.query
        
        if action:
            query = query.filter(AdminLog.action == action)
        
        pagination = query.order_by(AdminLog.created_at.desc())\
            .paginate(page=page, per_page=per_page, error_out=False)
        
        logs = [log.to_dict() for log in pagination.items]
        
        return jsonify({
            'success': True,
            'data': logs,
            'total': pagination.total,
            'page': page,
            'per_page': per_page
        })
        
    except Exception as e:
        current_app.logger.error(f'获取管理员日志错误: {str(e)}')
        return jsonify({
            'success': False,
            'message': '获取日志失败'
        }), 500