# -*- coding: utf-8 -*-
"""
恒兆公馆车位开盘小程序 - 扩展模块
"""

from flask_sqlalchemy import SQLAlchemy
from flask_jwt_extended import JWTManager
from flask_socketio import SocketIO
from flask_cors import CORS

# 初始化扩展
db = SQLAlchemy()
jwt = JWTManager()
socketio = SocketIO()
cors = CORS()