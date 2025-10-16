# -*- coding: utf-8 -*-
"""
恒兆公馆车位开盘小程序 - Flask后端主应用
"""

from flask import Flask, jsonify, request, g
from datetime import datetime, timedelta
import os
import json
import time

# 加载.env文件
try:
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:
    print("警告: python-dotenv未安装，将使用环境变量或默认配置")

# 从extensions模块导入扩展实例
from extensions import db, jwt, socketio, cors

def create_app(config_name='development'):
    """应用工厂函数"""
    app = Flask(__name__)
    
    # 加载配置
    from config import config
    app.config.from_object(config[config_name])
    
    # 初始化扩展
    db.init_app(app)
    jwt.init_app(app)
    socketio.init_app(app, cors_allowed_origins="*", async_mode='threading')
    cors.init_app(app)

    # 添加请求日志中间件
    @app.before_request
    def log_request_info():
        """记录请求信息"""
        g.start_time = time.time()

        # 获取客户端IP
        if request.headers.get('X-Forwarded-For'):
            ip = request.headers.get('X-Forwarded-For').split(',')[0].strip()
        elif request.headers.get('X-Real-IP'):
            ip = request.headers.get('X-Real-IP')
        else:
            ip = request.remote_addr or 'unknown'

        # 记录请求基本信息
        print(f"\n{'='*60}")
        print(f"🚀 新请求: {request.method} {request.url}")
        print(f"📅 时间: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
        print(f"🌐 IP: {ip}")
        print(f"🔧 User-Agent: {request.headers.get('User-Agent', 'unknown')}")

        # 记录请求头（排除敏感信息）
        print(f"📋 请求头:")
        safe_headers = {}
        for key, value in request.headers.items():
            if key.lower() not in ['authorization', 'cookie', 'x-api-key']:
                safe_headers[key] = value
            elif key.lower() == 'authorization':
                # 只显示token的前10个字符
                if value and value.startswith('Bearer '):
                    token = value[7:17] + '...' if len(value) > 17 else value[7:]
                    safe_headers[key] = f"Bearer {token}"
                else:
                    safe_headers[key] = "***"
        print(f"   {json.dumps(safe_headers, indent=2, ensure_ascii=False)}")

        # 记录请求体
        if request.is_json:
            try:
                body = request.get_json(silent=True)
                if body:
                    # 限制打印的JSON大小
                    body_str = json.dumps(body, indent=2, ensure_ascii=False)
                    if len(body_str) > 500:
                        body_str = body_str[:500] + '\n   ... (内容过长，已截断)'
                    print(f"📦 请求体 (JSON):")
                    print(f"   {body_str}")
                else:
                    print(f"📦 请求体: 空")
            except Exception as e:
                print(f"📦 请求体: 解析JSON失败 - {e}")
        elif request.form:
            print(f"📦 请求体 (Form):")
            for key, value in request.form.items():
                # 隐藏敏感字段
                if key.lower() in ['password', 'token', 'secret']:
                    value = "***"
                print(f"   {key}: {value}")
        elif request.data:
            data_str = request.data.decode('utf-8', errors='ignore')
            if len(data_str) > 200:
                data_str = data_str[:200] + '... (内容过长，已截断)'
            print(f"📦 请求体 (Raw): {data_str}")
        else:
            print(f"📦 请求体: 无")

    @app.after_request
    def log_response_info(response):
        """记录响应信息"""
        duration = time.time() - g.start_time

        print(f"✅ 响应: {response.status_code}")
        print(f"⏱️  耗时: {duration:.3f}s")

        # 记录响应头
        print(f"📤 响应头:")
        safe_response_headers = {}
        for key, value in response.headers.items():
            if key.lower() not in ['set-cookie']:
                safe_response_headers[key] = value
        print(f"   {json.dumps(dict(safe_response_headers), indent=2, ensure_ascii=False)}")

        # 记录响应体（限制大小）
        if response.content_type and 'application/json' in response.content_type:
            try:
                response.get_data()  # 确保数据已加载
                if hasattr(response, 'data') and response.data:
                    response_str = response.data.decode('utf-8', errors='ignore')
                    if len(response_str) > 500:
                        response_str = response_str[:500] + '\n   ... (内容过长，已截断)'
                    print(f"📦 响应体:")
                    print(f"   {response_str}")
            except Exception as e:
                print(f"📦 响应体: 无法读取 - {e}")

        print(f"{'='*60}\n")

        return response
    
    # 导入模型
    from models import User, Parking, Favorite, Purchase, Admin, AdminLog, SystemSetting
    
    # 注册路由
    from routes.auth import auth_bp
    from routes.user import user_bp
    from routes.parking import parking_bp
    from routes.purchase import purchase_bp
    from routes.admin import admin_bp
    from routes.dashboard import dashboard_bp
    from routes.system import system_bp

    app.register_blueprint(auth_bp, url_prefix='/api/auth')
    app.register_blueprint(user_bp, url_prefix='/api/user')
    # Register parking blueprint with plural URL for miniprogram compatibility
    app.register_blueprint(parking_bp, url_prefix='/api/parkings')
    app.register_blueprint(purchase_bp, url_prefix='/api/purchases')
    app.register_blueprint(admin_bp, url_prefix='/api/admin')
    app.register_blueprint(dashboard_bp, url_prefix='/api/dashboard')
    app.register_blueprint(system_bp, url_prefix='/api/system')
    
    # WebSocket事件处理
    from websocket import init_websocket
    init_websocket(socketio)
    
    # 健康检查接口
    @app.route('/health')
    def health_check():
        return jsonify({
            'status': 'healthy',
            'message': '恒兆公馆车位开盘小程序后端服务运行正常'
        })
    
    # 错误处理
    @app.errorhandler(404)
    def not_found(error):
        return jsonify({
            'success': False,
            'message': '接口不存在'
        }), 404
    
    @app.errorhandler(500)
    def internal_error(error):
        return jsonify({
            'success': False,
            'message': '服务器内部错误'
        }), 500
    
    return app

if __name__ == '__main__':
    app = create_app()
    socketio.run(app, debug=True, host='0.0.0.0', port=5001, allow_unsafe_werkzeug=True)