# -*- coding: utf-8 -*-
"""
恒兆公馆车位开盘小程序 - Flask后端主应用
"""

from flask import Flask, jsonify
from datetime import timedelta
import os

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
    
    # 导入模型
    from models import User, Parking, Favorite, Purchase, Admin, AdminLog, SystemSetting
    
    # 注册路由
    from routes.auth import auth_bp
    from routes.parking import parking_bp
    from routes.admin import admin_bp
    from routes.dashboard import dashboard_bp
    
    app.register_blueprint(auth_bp, url_prefix='/api/auth')
    app.register_blueprint(parking_bp, url_prefix='/api/parking')
    app.register_blueprint(admin_bp, url_prefix='/api/admin')
    app.register_blueprint(dashboard_bp, url_prefix='/api/dashboard')
    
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
    socketio.run(app, debug=True, host='0.0.0.0', port=5001)