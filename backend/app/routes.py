from flask import Blueprint, request, jsonify
from flask_jwt_extended import create_access_token, jwt_required, get_jwt_identity
from app.models import db, User, Parking, Favorite, Purchase, Admin, SystemSetting
from datetime import datetime
import requests

# 创建蓝图
auth_bp = Blueprint('auth', __name__, url_prefix='/api/auth')
parking_bp = Blueprint('parking', __name__, url_prefix='/api/parking')
favorite_bp = Blueprint('favorite', __name__, url_prefix='/api/favorites')
purchase_bp = Blueprint('purchase', __name__, url_prefix='/api/purchases')
admin_bp = Blueprint('admin', __name__, url_prefix='/api/admin')
stats_bp = Blueprint('stats', __name__, url_prefix='/api/statistics')

# 认证相关路由
@auth_bp.route('/wechat-login', methods=['POST'])
def wechat_login():
    data = request.get_json()
    code = data.get('code')
    phone = data.get('phone')
    
    if not code or not phone:
        return jsonify({'success': False, 'message': '缺少必要参数'}), 400
    
    # TODO: 调用微信API获取openid
    # 这里先模拟返回
    openid = f'mock_openid_{phone}'
    
    # 查找或创建用户
    user = User.query.filter_by(phone=phone).first()
    if not user:
        user = User(
            phone=phone,
            id_card='',  # 需要后续完善
            name=f'用户{phone[-4:]}',
            wechat_openid=openid
        )
        db.session.add(user)
        db.session.commit()
    
    # 生成JWT token
    access_token = create_access_token(identity=user.id)
    
    return jsonify({
        'success': True,
        'token': access_token,
        'user': user.to_dict(),
        'expires_in': 86400  # 24小时
    })

@admin_bp.route('/login', methods=['POST'])
def admin_login():
    data = request.get_json()
    username = data.get('username')
    password = data.get('password')
    
    if not username or not password:
        return jsonify({'success': False, 'message': '用户名和密码不能为空'}), 400
    
    admin = Admin.query.filter_by(username=username).first()
    if not admin or not admin.check_password(password):
        return jsonify({'success': False, 'message': '用户名或密码错误'}), 401
    
    # 更新最后登录时间
    admin.last_login = datetime.utcnow()
    db.session.commit()
    
    # 生成JWT token
    access_token = create_access_token(identity=f'admin_{admin.id}')
    
    return jsonify({
        'success': True,
        'token': access_token,
        'admin': admin.to_dict(),
        'expires_in': 86400
    })

# 车位相关路由
@parking_bp.route('/list', methods=['GET'])
def get_parking_list():
    floor = request.args.get('floor', type=int)
    status = request.args.get('status')
    
    query = Parking.query
    if floor:
        query = query.filter_by(floor=floor)
    if status:
        query = query.filter_by(status=status)
    
    parkings = query.all()
    
    # 统计信息
    total = Parking.query.count()
    available = Parking.query.filter_by(status='available').count()
    sold = Parking.query.filter_by(status='sold').count()
    
    return jsonify({
        'success': True,
        'parkings': [p.to_dict() for p in parkings],
        'total': total,
        'available': available,
        'sold': sold
    })

@parking_bp.route('/<parking_id>', methods=['GET'])
def get_parking_detail(parking_id):
    parking = Parking.query.get_or_404(parking_id)
    return jsonify({
        'success': True,
        'parking': parking.to_dict()
    })

@parking_bp.route('/<parking_id>', methods=['PUT'])
@jwt_required()
def update_parking(parking_id):
    current_user_id = get_jwt_identity()
    if not str(current_user_id).startswith('admin_'):
        return jsonify({'success': False, 'message': '权限不足'}), 403
    
    parking = Parking.query.get_or_404(parking_id)
    data = request.get_json()
    
    if 'status' in data:
        parking.status = data['status']
    if 'price' in data:
        parking.price = data['price']
    
    db.session.commit()
    
    return jsonify({
        'success': True,
        'parking': parking.to_dict()
    })

# 收藏相关路由
@favorite_bp.route('', methods=['POST'])
@jwt_required()
def add_favorite():
    current_user_id = get_jwt_identity()
    data = request.get_json()
    parking_id = data.get('parking_id')
    
    if not parking_id:
        return jsonify({'success': False, 'message': '车位ID不能为空'}), 400
    
    # 检查车位是否存在
    parking = Parking.query.get(parking_id)
    if not parking:
        return jsonify({'success': False, 'message': '车位不存在'}), 404
    
    # 检查是否已收藏
    existing = Favorite.query.filter_by(user_id=current_user_id, parking_id=parking_id).first()
    if existing:
        return jsonify({'success': False, 'message': '已收藏该车位'}), 400
    
    # 检查收藏数量限制
    favorite_count = Favorite.query.filter_by(user_id=current_user_id).count()
    if favorite_count >= 5:  # 最多收藏5个
        return jsonify({'success': False, 'message': '最多只能收藏5个车位'}), 400
    
    # 添加收藏
    favorite = Favorite(user_id=current_user_id, parking_id=parking_id)
    db.session.add(favorite)
    
    # 更新车位收藏数
    parking.favorite_count += 1
    db.session.commit()
    
    return jsonify({
        'success': True,
        'favorite': favorite.to_dict()
    })

@favorite_bp.route('/<parking_id>', methods=['DELETE'])
@jwt_required()
def remove_favorite(parking_id):
    current_user_id = get_jwt_identity()
    
    favorite = Favorite.query.filter_by(user_id=current_user_id, parking_id=parking_id).first()
    if not favorite:
        return jsonify({'success': False, 'message': '未收藏该车位'}), 404
    
    # 删除收藏
    db.session.delete(favorite)
    
    # 更新车位收藏数
    parking = Parking.query.get(parking_id)
    if parking:
        parking.favorite_count = max(0, parking.favorite_count - 1)
    
    db.session.commit()
    
    return jsonify({'success': True, 'message': '取消收藏成功'})

@favorite_bp.route('', methods=['GET'])
@jwt_required()
def get_favorites():
    current_user_id = get_jwt_identity()
    favorites = Favorite.query.filter_by(user_id=current_user_id).all()
    
    return jsonify({
        'success': True,
        'favorites': [f.to_dict() for f in favorites]
    })

# 认购相关路由
@purchase_bp.route('', methods=['POST'])
@jwt_required()
def create_purchase():
    current_user_id = get_jwt_identity()
    data = request.get_json()
    parking_id = data.get('parking_id')
    
    if not parking_id:
        return jsonify({'success': False, 'message': '车位ID不能为空'}), 400
    
    try:
        # 检查用户是否已有认购
        existing_purchase = Purchase.query.filter_by(user_id=current_user_id).first()
        if existing_purchase:
            return jsonify({'success': False, 'message': '您已认购其他车位'}), 400
        
        # 检查车位是否可用
        parking = Parking.query.filter_by(id=parking_id, status='available').first()
        if not parking:
            return jsonify({'success': False, 'message': '车位不可用'}), 400
        
        # 创建认购记录
        purchase = Purchase(user_id=current_user_id, parking_id=parking_id)
        parking.status = 'sold'
        
        db.session.add(purchase)
        db.session.commit()
        
        return jsonify({
            'success': True,
            'purchase': purchase.to_dict(),
            'message': '认购成功'
        })
    
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': '认购失败，请重试'}), 500

@purchase_bp.route('', methods=['GET'])
@jwt_required()
def get_purchases():
    current_user_id = get_jwt_identity()
    
    if str(current_user_id).startswith('admin_'):
        # 管理员查看所有认购
        purchases = Purchase.query.all()
    else:
        # 用户查看自己的认购
        purchases = Purchase.query.filter_by(user_id=current_user_id).all()
    
    return jsonify({
        'success': True,
        'purchases': [p.to_dict() for p in purchases]
    })

# 统计相关路由
@stats_bp.route('/dashboard', methods=['GET'])
@jwt_required()
def get_dashboard_stats():
    current_user_id = get_jwt_identity()
    if not str(current_user_id).startswith('admin_'):
        return jsonify({'success': False, 'message': '权限不足'}), 403
    
    total_users = User.query.count()
    total_parkings = Parking.query.count()
    available_parkings = Parking.query.filter_by(status='available').count()
    sold_parkings = Parking.query.filter_by(status='sold').count()
    total_favorites = Favorite.query.count()
    total_purchases = Purchase.query.count()
    
    return jsonify({
        'success': True,
        'stats': {
            'total_users': total_users,
            'total_parkings': total_parkings,
            'available_parkings': available_parkings,
            'sold_parkings': sold_parkings,
            'total_favorites': total_favorites,
            'total_purchases': total_purchases
        }
    })

def register_routes(app):
    """注册所有路由"""
    app.register_blueprint(auth_bp)
    app.register_blueprint(parking_bp)
    app.register_blueprint(favorite_bp)
    app.register_blueprint(purchase_bp)
    app.register_blueprint(admin_bp)
    app.register_blueprint(stats_bp)