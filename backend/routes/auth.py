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
import base64
from Crypto.Cipher import AES
from Crypto.Util.Padding import unpad
import hashlib

auth_bp = Blueprint('auth', __name__)

def decrypt_wechat_phone(encrypted_data_str, iv_str, session_key_str):
    """
    解密微信手机号

    Args:
        encrypted_data_str: 加密的手机号数据（Base64字符串）
        iv_str: 初始向量（Base64字符串）
        session_key_str: 会话密钥（Base64字符串）

    Returns:
        dict: 解密后的手机号信息
    """
    try:
        # Base64解码
        encrypted_data = base64.b64decode(encrypted_data_str)
        iv = base64.b64decode(iv_str)
        session_key = base64.b64decode(session_key_str)

        # AES解密
        cipher = AES.new(session_key, AES.MODE_CBC, iv)
        decrypted_data = unpad(cipher.decrypt(encrypted_data), AES.block_size)

        # 解析JSON
        phone_info = json.loads(decrypted_data.decode('utf-8'))

        current_app.logger.info(f"手机号解密成功: {phone_info}")
        return phone_info

    except Exception as e:
        current_app.logger.error(f"手机号解密失败: {str(e)}")
        raise Exception(f"手机号解密失败: {str(e)}")

def validate_user_info(user_info):
    """
    验证用户信息的完整性

    Args:
        user_info: 解密后的用户信息

    Returns:
        bool: 验证结果
    """
    # 检查水印
    if 'watermark' not in user_info:
        return False

    watermark = user_info['watermark']
    current_timestamp = int(datetime.now().timestamp())

    # 检查时间戳（5分钟内有效）
    if 'timestamp' not in watermark:
        return False

    if abs(current_timestamp - watermark['timestamp']) > 300:
        return False

    return True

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

# 新增：小程序微信手机号登录接口
@auth_bp.route('/wx-phone-login', methods=['POST'])
def wx_phone_login():
    """微信小程序手机号登录"""
    try:
        data = request.get_json()
        code = data.get('code')
        encryptedData = data.get('encryptedData')
        iv = data.get('iv')

        if not code:
            return jsonify({
                'code': 400,
                'message': '缺少登录凭证',
                'data': None
            }), 400

        # 开发环境：如果没有encryptedData，使用模拟手机号登录
        if not encryptedData or not iv:
            current_app.logger.info('开发环境：使用模拟手机号登录')
            # 模拟解密手机号
            mock_phone = f'138{str(int(datetime.utcnow().timestamp()))[-8:]}'
            mock_openid = f'mock_openid_{code}'

            # 查找或创建用户
            user = User.query.filter_by(wechat_openid=mock_openid).first()

            if not user:
                # 检查手机号是否已存在
                existing_user = User.query.filter_by(phone=mock_phone).first()
                if existing_user:
                    # 更新已存在用户的openid
                    existing_user.wechat_openid = mock_openid
                    existing_user.updated_at = datetime.utcnow()
                    user = existing_user
                else:
                    # 创建新用户
                    user = User(
                        phone=mock_phone,
                        name=f'微信用户{mock_phone[-4:]}',
                        wechat_openid=mock_openid
                    )
                    db.session.add(user)

                db.session.commit()
            else:
                # 更新最后登录时间
                user.last_login = datetime.utcnow()
                db.session.commit()

        else:
            # 生产环境：真实解密手机号
            # 这里需要使用微信提供的解密方法解密手机号
            # 由于需要依赖库，这里先提供基本框架

            # 1. 先通过code获取session_key和openid
            wechat_url = 'https://api.weixin.qq.com/sns/jscode2session'
            wechat_params = {
                'appid': current_app.config.get('WECHAT_APP_ID', ''),
                'secret': current_app.config.get('WECHAT_APP_SECRET', ''),
                'js_code': code,
                'grant_type': 'authorization_code'
            }

            # 检查微信配置
            wechat_app_id = current_app.config.get('WECHAT_APP_ID', '')
            wechat_app_secret = current_app.config.get('WECHAT_APP_SECRET', '')

            current_app.logger.info(f"微信配置检查: APP_ID={wechat_app_id}, APP_SECRET={'已设置' if wechat_app_secret else '未设置'}")

            # 开发环境中，检查是否为测试配置
            if wechat_app_id == 'wx_test_app_id_for_development' or not wechat_app_id or not wechat_app_secret:
                # 开发环境：使用模拟数据
                current_app.logger.info("开发环境：使用模拟微信登录数据")
                session_key = f'mock_session_key_{code}'
                openid = f'mock_openid_{code}'
            else:
                response = requests.get(wechat_url, params=wechat_params)
                wechat_data = response.json()
                current_app.logger.info("微信登录接口返回: " + str(wechat_data))

                if 'errcode' in wechat_data:
                    current_app.logger.error(f'微信登录失败: {wechat_data}')
                    return jsonify({
                        'code': 400,
                        'message': '微信登录失败',
                        'data': None
                    }), 400

                session_key = wechat_data.get('session_key')
                openid = wechat_data.get('openid')

            # 2. 解密手机号
            try:
                current_app.logger.info("开始解密手机号...")

                # 使用真实的解密逻辑
                phone_info = decrypt_wechat_phone(encryptedData, iv, session_key)

                # 验证解密结果
                if not validate_user_info(phone_info):
                    current_app.logger.error("用户信息验证失败")
                    return jsonify({
                        'code': 400,
                        'message': '用户信息验证失败',
                        'data': None
                    }), 400

                # 获取手机号
                phone = phone_info.get('phoneNumber')
                country_code = phone_info.get('countryCode', '86')
                pure_phone = phone_info.get('purePhoneNumber')

                if not phone:
                    current_app.logger.error("解密结果中没有找到手机号")
                    return jsonify({
                        'code': 400,
                        'message': '手机号解密失败',
                        'data': None
                    }), 400

                current_app.logger.info(f"手机号解密成功: {phone} (国家码: {country_code})")

            except Exception as decrypt_error:
                current_app.logger.error(f'手机号解密失败: {str(decrypt_error)}')
                return jsonify({
                    'code': 400,
                    'message': f'手机号解密失败: {str(decrypt_error)}',
                    'data': None
                }), 400

            # 3. 查找或创建用户
            user = User.query.filter_by(wechat_openid=openid).first()

            if not user:
                # 检查手机号是否已存在
                existing_user = User.query.filter_by(phone=phone).first()
                if existing_user:
                    # 更新已存在用户的openid
                    existing_user.wechat_openid = openid
                    existing_user.updated_at = datetime.utcnow()
                    user = existing_user
                else:
                    # 创建新用户
                    user = User(
                        phone=phone,
                        name=f'微信用户{phone[-4:]}',
                        wechat_openid=openid
                    )
                    db.session.add(user)

                db.session.commit()
            else:
                # 更新用户信息
                if phone and user.phone != phone:
                    user.phone = phone
                user.last_login = datetime.utcnow()
                user.updated_at = datetime.utcnow()
                db.session.commit()

        # 生成JWT token
        access_token = create_access_token(
            identity=str(user.id),
            additional_claims={'user_type': 'customer'}
        )

        # 返回前端期望的格式
        return jsonify({
            'code': 0,
            'message': '登录成功',
            'data': {
                'token': access_token,
                'userInfo': user.to_dict()
            }
        })

    except Exception as e:
        current_app.logger.error(f'微信手机号登录错误: {str(e)}')
        return jsonify({
            'code': 500,
            'message': '登录失败，请重试',
            'data': None
        }), 500

# 新增：小程序微信登录接口（兼容前端调用格式）
@auth_bp.route('/wx-login', methods=['POST'])
def wx_login():
    """微信小程序登录"""
    try:
        data = request.get_json()
        code = data.get('code')
        userInfo = data.get('userInfo', {})

        # 从userInfo中提取信息
        name = userInfo.get('nickName', '微信用户')
        avatarUrl = userInfo.get('avatarUrl', '')

        # 开发环境中，如果没有真实的微信code，使用模拟登录
        if not code:
            # 模拟登录，创建一个测试用户
            mock_openid = f'mock_openid_{int(datetime.utcnow().timestamp())}'

            # 查找或创建用户
            user = User.query.filter_by(wechat_openid=mock_openid).first()

            if not user:
                # 创建新用户
                user = User(
                    phone='',  # 开发环境可以为空
                    name=name,
                    wechat_openid=mock_openid
                )
                db.session.add(user)
                db.session.commit()
        else:
            # 真实的微信登录逻辑
            wechat_url = 'https://api.weixin.qq.com/sns/jscode2session'
            wechat_params = {
                'appid': current_app.config.get('WECHAT_APP_ID', ''),
                'secret': current_app.config.get('WECHAT_APP_SECRET', ''),
                'js_code': code,
                'grant_type': 'authorization_code'
            }

            # 在开发环境中，如果没有配置微信参数，使用模拟数据
            if not current_app.config.get('WECHAT_APP_ID'):
                openid = f'mock_openid_{code}'
            else:
                response = requests.get(wechat_url, params=wechat_params)
                wechat_data = response.json()

                if 'errcode' in wechat_data:
                    return jsonify({
                        'code': 400,
                        'message': '微信登录失败',
                        'data': None
                    }), 400

                openid = wechat_data.get('openid')

            # 查找或创建用户
            user = User.query.filter_by(wechat_openid=openid).first()

            if not user:
                # 创建新用户
                user = User(
                    phone='',  # 可能需要后续补充
                    name=name,
                    wechat_openid=openid
                )
                db.session.add(user)
                db.session.commit()
            else:
                # 更新用户信息
                if name and user.name != name:
                    user.name = name
                user.updated_at = datetime.utcnow()
                db.session.commit()

        # 生成JWT token
        access_token = create_access_token(
            identity=str(user.id),
            additional_claims={'user_type': 'customer'}
        )

        # 返回前端期望的格式
        return jsonify({
            'code': 0,
            'message': '登录成功',
            'data': {
                'token': access_token,
                'userInfo': user.to_dict()
            }
        })

    except Exception as e:
        current_app.logger.error(f'微信登录错误: {str(e)}')
        return jsonify({
            'code': 500,
            'message': '登录失败，请重试',
            'data': None
        }), 500