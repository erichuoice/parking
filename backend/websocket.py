# -*- coding: utf-8 -*-
"""
恒兆公馆车位开盘小程序 - WebSocket事件处理
"""

from flask_socketio import emit, join_room, leave_room, disconnect
from flask_jwt_extended import decode_token, get_jwt_identity
from flask import current_app, request
from models import User, Admin
from datetime import datetime
import json

# 存储连接的用户信息
connected_users = {}

def init_websocket(socketio):
    """初始化WebSocket事件处理"""

    @socketio.on('connect')
    def on_connect(auth=None):
        """客户端连接事件"""
        try:
            # 获取客户端IP
            if hasattr(request, 'remote_addr'):
                ip = request.remote_addr or 'unknown'
            elif hasattr(request, 'sid'):
                ip = f'session_{request.sid}'
            else:
                ip = 'unknown'

            print(f"\n{'='*50}")
            print(f"🔌 WebSocket连接请求")
            print(f"📅 时间: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
            print(f"🌐 IP: {ip}")
            print(f"🆔 Session ID: {request.sid}")

            if auth:
                print(f"🔑 认证信息: {json.dumps(auth, ensure_ascii=False)}")
            else:
                print(f"🔑 认证信息: 无")

            # 验证JWT token
            if auth and 'token' in auth:
                try:
                    token_data = decode_token(auth['token'])
                    user_id = token_data['sub']
                    user_type = token_data.get('user_type', 'user')
                    
                    # 存储用户连接信息
                    connected_users[request.sid] = {
                        'user_id': user_id,
                        'user_type': user_type,
                        'connected_at': datetime.utcnow().isoformat()
                    }
                    
                    print(f"✅ WebSocket认证成功: 用户 {user_id} ({user_type})")
                    print(f"{'='*50}\n")
                    current_app.logger.info(f'用户 {user_id} ({user_type}) 已连接 WebSocket')

                    # 发送连接成功消息
                    emit('connected', {
                        'success': True,
                        'message': '连接成功',
                        'user_id': user_id,
                        'user_type': user_type
                    })

                except Exception as e:
                    print(f"❌ WebSocket认证失败: {str(e)}")
                    print(f"{'='*50}\n")
                    current_app.logger.error(f'WebSocket token验证失败: {str(e)}')
                    emit('error', {'message': 'Token验证失败'})
                    disconnect()
                    return False
            else:
                # 允许匿名连接（用于查看车位状态）
                connected_users[request.sid] = {
                    'user_id': None,
                    'user_type': 'anonymous',
                    'connected_at': datetime.utcnow().isoformat()
                }

                print(f"✅ WebSocket匿名连接成功")
                print(f"{'='*50}\n")
                emit('connected', {
                    'success': True,
                    'message': '匿名连接成功',
                    'user_type': 'anonymous'
                })

        except Exception as e:
            print(f"❌ WebSocket连接错误: {str(e)}")
            print(f"{'='*50}\n")
            current_app.logger.error(f'WebSocket连接错误: {str(e)}')
            emit('error', {'message': '连接失败'})
            disconnect()
            return False
    
    @socketio.on('disconnect')
    def on_disconnect():
        """客户端断开连接事件"""
        try:
            if request.sid in connected_users:
                user_info = connected_users[request.sid]
                user_id = user_info.get("user_id", "匿名")
                user_type = user_info.get("user_type", "unknown")

                print(f"\n{'='*50}")
                print(f"🔌 WebSocket断开连接")
                print(f"📅 时间: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
                print(f"🆔 Session ID: {request.sid}")
                print(f"👤 用户: {user_id} ({user_type})")
                print(f"{'='*50}\n")

                current_app.logger.info(f'用户 {user_id} ({user_type}) 断开 WebSocket 连接')
                del connected_users[request.sid]
            else:
                print(f"\n{'='*50}")
                print(f"🔌 WebSocket断开连接")
                print(f"📅 时间: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
                print(f"🆔 Session ID: {request.sid}")
                print(f"👤 用户: 未知 (未在连接列表中)")
                print(f"{'='*50}\n")
        except Exception as e:
            print(f"❌ WebSocket断开连接错误: {str(e)}")
            current_app.logger.error(f'WebSocket断开连接错误: {str(e)}')
    
    @socketio.on('join_floor')
    def on_join_floor(data):
        """加入楼层房间"""
        try:
            floor = data.get('floor')
            if floor is not None:
                room = f'parking_{floor}'
                join_room(room)
                
                current_app.logger.info(f'用户 {request.sid} 加入楼层 {floor} 房间')
                
                emit('joined_floor', {
                    'success': True,
                    'floor': floor,
                    'message': f'已加入{floor}楼车位状态监听'
                })
            else:
                emit('error', {'message': '楼层参数无效'})
                
        except Exception as e:
            current_app.logger.error(f'加入楼层房间错误: {str(e)}')
            emit('error', {'message': '加入楼层房间失败'})
    
    @socketio.on('leave_floor')
    def on_leave_floor(data):
        """离开楼层房间"""
        try:
            floor = data.get('floor')
            if floor is not None:
                room = f'parking_{floor}'
                leave_room(room)
                
                current_app.logger.info(f'用户 {request.sid} 离开楼层 {floor} 房间')
                
                emit('left_floor', {
                    'success': True,
                    'floor': floor,
                    'message': f'已离开{floor}楼车位状态监听'
                })
            else:
                emit('error', {'message': '楼层参数无效'})
                
        except Exception as e:
            current_app.logger.error(f'离开楼层房间错误: {str(e)}')
            emit('error', {'message': '离开楼层房间失败'})
    
    @socketio.on('join_admin')
    def on_join_admin():
        """管理员加入管理房间"""
        try:
            if request.sid in connected_users:
                user_info = connected_users[request.sid]
                if user_info.get('user_type') == 'admin':
                    join_room('admin_room')
                    
                    current_app.logger.info(f'管理员 {user_info.get("user_id")} 加入管理房间')
                    
                    emit('joined_admin', {
                        'success': True,
                        'message': '已加入管理员房间'
                    })
                else:
                    emit('error', {'message': '需要管理员权限'})
            else:
                emit('error', {'message': '用户未认证'})
                
        except Exception as e:
            current_app.logger.error(f'加入管理员房间错误: {str(e)}')
            emit('error', {'message': '加入管理员房间失败'})
    
    @socketio.on('get_online_stats')
    def on_get_online_stats():
        """获取在线统计信息（仅管理员）"""
        try:
            if request.sid in connected_users:
                user_info = connected_users[request.sid]
                if user_info.get('user_type') == 'admin':
                    # 统计在线用户
                    total_online = len(connected_users)
                    user_online = sum(1 for u in connected_users.values() if u.get('user_type') == 'user')
                    admin_online = sum(1 for u in connected_users.values() if u.get('user_type') == 'admin')
                    anonymous_online = sum(1 for u in connected_users.values() if u.get('user_type') == 'anonymous')
                    
                    emit('online_stats', {
                        'success': True,
                        'data': {
                            'total': total_online,
                            'users': user_online,
                            'admins': admin_online,
                            'anonymous': anonymous_online
                        }
                    })
                else:
                    emit('error', {'message': '需要管理员权限'})
            else:
                emit('error', {'message': '用户未认证'})
                
        except Exception as e:
            current_app.logger.error(f'获取在线统计错误: {str(e)}')
            emit('error', {'message': '获取在线统计失败'})
    
    @socketio.on('ping')
    def on_ping():
        """心跳检测"""
        emit('pong', {'timestamp': datetime.utcnow().isoformat()})
    
    return socketio

def broadcast_parking_status_change(socketio, parking_id, status, floor, user_id=None):
    """广播车位状态变化"""
    try:
        data = {
            'parking_id': parking_id,
            'status': status,
            'floor': floor,
            'timestamp': datetime.utcnow().isoformat()
        }
        
        if user_id:
            data['user_id'] = user_id
        
        # 向楼层房间广播
        socketio.emit('parking_status_change', data, room=f'parking_{floor}')
        
        # 向管理员房间广播
        socketio.emit('parking_status_change', data, room='admin_room')
        
        current_app.logger.info(f'广播车位状态变化: {parking_id} -> {status}')
        
    except Exception as e:
        current_app.logger.error(f'广播车位状态变化错误: {str(e)}')

def broadcast_purchase_countdown(socketio, parking_id, remaining_time, floor):
    """广播认购倒计时"""
    try:
        data = {
            'parking_id': parking_id,
            'remaining_time': remaining_time,
            'floor': floor,
            'timestamp': datetime.utcnow().isoformat()
        }
        
        # 向楼层房间广播
        socketio.emit('purchase_countdown', data, room=f'parking_{floor}')
        
        # 向管理员房间广播
        socketio.emit('purchase_countdown', data, room='admin_room')
        
    except Exception as e:
        current_app.logger.error(f'广播认购倒计时错误: {str(e)}')

def broadcast_system_notification(socketio, message, notification_type='info', target='all'):
    """广播系统通知"""
    try:
        data = {
            'message': message,
            'type': notification_type,
            'timestamp': datetime.utcnow().isoformat()
        }
        
        if target == 'all':
            socketio.emit('system_notification', data)
        elif target == 'admin':
            socketio.emit('system_notification', data, room='admin_room')
        elif target.startswith('floor_'):
            floor = target.replace('floor_', '')
            socketio.emit('system_notification', data, room=f'parking_{floor}')
        
        current_app.logger.info(f'广播系统通知: {message} (目标: {target})')
        
    except Exception as e:
        current_app.logger.error(f'广播系统通知错误: {str(e)}')

def get_connected_users_count():
    """获取在线用户数量"""
    return len(connected_users)

def get_connected_users_by_type(user_type):
    """根据用户类型获取在线用户数量"""
    return sum(1 for u in connected_users.values() if u.get('user_type') == user_type)