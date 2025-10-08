# -*- coding: utf-8 -*-
"""
恒兆公馆车位开盘小程序 - 认证相关API
"""

from flask import Blueprint, request, jsonify, current_app
from flask_jwt_extended import create_access_token, jwt_required, get_jwt_identity, get_jwt
from extensions import db
from models import User, Admin
from datetime import datetime
import requests
import json

auth_bp = Blueprint('auth', __name__)

@auth_bp.route('/register', methods=['POST'])
def register():
    """用户注册"""
    try:
        data = request.get_json()
        phone = data.get('phone')
        password = data.get('password')
        name = data.get('name', '')
        id_card = data.get('id_card', '')
        
        if not phone or not password:
            return jsonify({
                'success': False,
                'message': '手机号和密码不能为空'
            }), 400
        
        # 检查手机号是否已存在
        existing_user = User.query.filter_by(phone=phone).first()
        if existing_user:
            return jsonify({
                'success': False,
                'message': '该手机号已注册'
            }), 400
        
        # 创建新用户
        user = User(
            phone=phone,
            name=name,
            id_card=id_card
        )
        user.set_password(password)
        db.session.add(user)
        db.session.commit()
        
        # 生成JWT token
        access_token = create_access_token(
            identity=str(user.id),
            additional_claims={'user_type': 'customer'}
        )
        
        return jsonify({
            'success': True,
            'message': '注册成功',
            'token': access_token,
            'user': user.to_dict(),
            'expires_in': current_app.config['JWT_ACCESS_TOKEN_EXPIRES'].total_seconds()
        })
        
    except Exception as e:
        current_app.logger.error(f'用户注册错误: {str(e)}')
        return jsonify({
            'success': False,
            'message': '注册失败，请重试'
        }), 500

@auth_bp.route('/login', methods=['POST'])
def login():
    """用户登录"""
    try:
        data = request.get_json()
        phone = data.get('phone')
        password = data.get('password')
        
        if not phone or not password:
            return jsonify({
                'success': False,
                'message': '手机号和密码不能为空'
            }), 400
        
        # 查找用户
        user = User.query.filter_by(phone=phone).first()
        
        if not user or not user.check_password(password):
            return jsonify({
                'success': False,
                'message': '手机号或密码错误'
            }), 401
        
        if not user.is_active:
            return jsonify({
                'success': False,
                'message': '账户已被禁用'
            }), 401
        
        # 更新最后登录时间
        user.last_login = datetime.utcnow()
        db.session.commit()
        
        # 生成JWT token
        access_token = create_access_token(
            identity=str(user.id),
            additional_claims={'user_type': 'customer'}
        )
        
        return jsonify({
            'success': True,
            'message': '登录成功',
            'token': access_token,
            'user': user.to_dict(),
            'expires_in': current_app.config['JWT_ACCESS_TOKEN_EXPIRES'].total_seconds()
        })
        
    except Exception as e:
        current_app.logger.error(f'用户登录错误: {str(e)}')
        return jsonify({
            'success': False,
            'message': '登录失败，请重试'
        }), 500

@auth_bp.route('/wechat-login', methods=['POST'])
def wechat_login():
    """微信小程序登录"""
    try:
        data = request.get_json()
        code = data.get('code')
        phone = data.get('phone')
        name = data.get('name', '')
        id_card = data.get('id_card', '')
        
        if not code or not phone:
            return jsonify({
                'success': False,
                'message': '缺少必要参数'
            }), 400
        
        # 调用微信API获取openid
        wechat_url = 'https://api.weixin.qq.com/sns/jscode2session'
        wechat_params = {
            'appid': current_app.config['WECHAT_APP_ID'],
            'secret': current_app.config['WECHAT_APP_SECRET'],
            'js_code': code,
            'grant_type': 'authorization_code'
        }
        
        # 在开发环境中，如果没有配置微信参数，使用模拟数据
        if not current_app.config['WECHAT_APP_ID']:
            openid = f'mock_openid_{phone}'
        else:
            response = requests.get(wechat_url, params=wechat_params)
            wechat_data = response.json()
            
            if 'errcode' in wechat_data:
                return jsonify({
                    'success': False,
                    'message': '微信登录失败',
                    'error': wechat_data.get('errmsg', '未知错误')
                }), 400
            
            openid = wechat_data.get('openid')
        
        # 查找或创建用户
        user = User.query.filter_by(wechat_openid=openid).first()
        
        if not user:
            # 检查手机号是否已存在
            existing_user = User.query.filter_by(phone=phone).first()
            if existing_user:
                return jsonify({
                    'success': False,
                    'message': '该手机号已注册'
                }), 400
            
            # 创建新用户
            user = User(
                phone=phone,
                name=name,
                id_card=id_card,
                wechat_openid=openid
            )
            db.session.add(user)
            db.session.commit()
        else:
            # 更新用户信息
            if name and user.name != name:
                user.name = name
            if id_card and user.id_card != id_card:
                user.id_card = id_card
            if phone and user.phone != phone:
                user.phone = phone
            user.updated_at = datetime.utcnow()
            db.session.commit()
        
        # 生成JWT token
        access_token = create_access_token(
            identity=str(user.id),
            additional_claims={'user_type': 'customer'}
        )
        
        return jsonify({
            'success': True,
            'message': '登录成功',
            'token': access_token,
            'user': user.to_dict(),
            'expires_in': current_app.config['JWT_ACCESS_TOKEN_EXPIRES'].total_seconds()
        })
        
    except Exception as e:
        current_app.logger.error(f'微信登录错误: {str(e)}')
        return jsonify({
            'success': False,
            'message': '登录失败，请重试'
        }), 500

@auth_bp.route('/admin-login', methods=['POST'])
def admin_login():
    """管理员登录"""
    try:
        data = request.get_json()
        username = data.get('username')
        password = data.get('password')
        
        if not username or not password:
            return jsonify({
                'success': False,
                'message': '用户名和密码不能为空'
            }), 400
        
        # 查找管理员
        admin = Admin.query.filter_by(username=username).first()
        
        if not admin or not admin.check_password(password):
            return jsonify({
                'success': False,
                'message': '用户名或密码错误'
            }), 401
        
        if not admin.is_active:
            return jsonify({
                'success': False,
                'message': '账户已被禁用'
            }), 401
        
        # 更新最后登录时间
        admin.last_login = datetime.utcnow()
        db.session.commit()
        
        # 生成JWT token
        access_token = create_access_token(
            identity=str(admin.id),
            additional_claims={'user_type': 'admin'}
        )
        
        return jsonify({
            'success': True,
            'message': '登录成功',
            'token': access_token,
            'admin': admin.to_dict(),
            'expires_in': current_app.config['JWT_ACCESS_TOKEN_EXPIRES'].total_seconds()
        })
        
    except Exception as e:
        current_app.logger.error(f'管理员登录错误: {str(e)}')
        return jsonify({
            'success': False,
            'message': '登录失败，请重试'
        }), 500

# 新增：获取当前登录用户信息（与前端 /api/auth/profile 对齐）
@auth_bp.route('/profile', methods=['GET'])
@jwt_required()
def profile():
    try:
        current_user_id = int(get_jwt_identity())
        claims = get_jwt()
        user_type = claims.get('user_type', 'customer')

        if user_type == 'admin':
            user = Admin.query.get(current_user_id)
        else:
            user = User.query.get(current_user_id)

        if not user:
            return jsonify({
                'success': False,
                'code': 404,
                'message': '用户不存在'
            }), 404

        return jsonify({
            'success': True,
            'code': 200,
            'data': user.to_dict(),
            'user_type': user_type
        })

    except Exception as e:
        current_app.logger.error(f'获取用户信息错误: {str(e)}')
        return jsonify({
            'success': False,
            'message': '获取用户信息失败'
        }), 500

@auth_bp.route('/verify-token', methods=['POST'])
@jwt_required()
def verify_token():
    """验证token有效性"""
    try:
        current_user_id = int(get_jwt_identity())
        
        # 根据token中的用户类型查找用户
        from flask_jwt_extended import get_jwt
        claims = get_jwt()
        user_type = claims.get('user_type', 'customer')
        
        if user_type == 'admin':
            user = Admin.query.get(current_user_id)
            if not user or not user.is_active:
                return jsonify({
                    'success': False,
                    'message': 'Token无效'
                }), 401
        else:
            user = User.query.get(current_user_id)
            if not user or not user.is_active:
                return jsonify({
                    'success': False,
                    'message': 'Token无效'
                }), 401
        
        return jsonify({
            'success': True,
            'message': 'Token有效',
            'user': user.to_dict(),
            'user_type': user_type
        })
        
    except Exception as e:
        current_app.logger.error(f'Token验证错误: {str(e)}')
        return jsonify({
            'success': False,
            'message': 'Token验证失败'
        }), 401

@auth_bp.route('/refresh-token', methods=['POST'])
@jwt_required(refresh=True)
def refresh_token():
    """刷新token（标准刷新端点，使用刷新令牌）"""
    try:
        current_user_id = get_jwt_identity()
        claims = get_jwt()
        user_type = claims.get('user_type', 'customer')

        new_token = create_access_token(
            identity=current_user_id,
            additional_claims={'user_type': user_type}
        )

        return jsonify({
            'success': True,
            'message': 'Token刷新成功',
            'token': new_token,
            'expires_in': current_app.config['JWT_ACCESS_TOKEN_EXPIRES'].total_seconds()
        })

    except Exception as e:
        current_app.logger.error(f'Token刷新错误: {str(e)}')
        return jsonify({
            'success': False,
            'message': 'Token刷新失败'
        }), 401

# 新增：兼容前端调用的 /api/auth/refresh（使用访问令牌也可刷新）
@auth_bp.route('/refresh', methods=['POST'])
@jwt_required(optional=True)
def refresh_access_token():
    try:
        current_user_id = get_jwt_identity()
        
        # 如果没有有效的token，返回401要求重新登录
        if not current_user_id:
            return jsonify({
                'success': False,
                'code': 401,
                'message': 'Token无效，请重新登录'
            }), 401
            
        claims = get_jwt()
        user_type = claims.get('user_type', 'customer')

        new_token = create_access_token(
            identity=current_user_id,
            additional_claims={'user_type': user_type}
        )

        return jsonify({
            'success': True,
            'code': 200,
            'data': {
                'access_token': new_token,
                'token_type': 'Bearer',
                'expires_in': current_app.config['JWT_ACCESS_TOKEN_EXPIRES'].total_seconds()
            }
        })

    except Exception as e:
        current_app.logger.error(f'访问令牌刷新错误: {str(e)}')
        return jsonify({
            'success': False,
            'code': 401,
            'message': 'Token刷新失败，请重新登录'
        }), 401