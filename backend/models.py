# -*- coding: utf-8 -*-
"""
恒兆公馆车位开盘小程序 - 数据模型
"""

from datetime import datetime
from sqlalchemy import UniqueConstraint
from werkzeug.security import generate_password_hash, check_password_hash

# 从extensions模块导入db实例
from extensions import db

class User(db.Model):
    """用户表"""
    __tablename__ = 'users'
    
    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    phone = db.Column(db.String(20), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(255))
    id_card = db.Column(db.String(20), unique=True, nullable=False, index=True)
    name = db.Column(db.String(50), nullable=False)
    wechat_openid = db.Column(db.String(100), unique=True, index=True)
    is_active = db.Column(db.Boolean, default=True)
    last_login = db.Column(db.DateTime)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # 关联关系
    favorites = db.relationship('Favorite', backref='user', lazy='dynamic', cascade='all, delete-orphan')
    purchases = db.relationship('Purchase', backref='user', lazy='dynamic', cascade='all, delete-orphan')
    
    def set_password(self, password):
        """设置密码"""
        self.password_hash = generate_password_hash(password, method='pbkdf2:sha256')
    
    def check_password(self, password):
        """验证密码"""
        if not self.password_hash:
            return False
        return check_password_hash(self.password_hash, password)
    
    def to_dict(self):
        return {
            'id': self.id,
            'phone': self.phone,
            'name': self.name,
            'is_active': self.is_active,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }
    
    def __repr__(self):
        return f'<User {self.phone}>'

class Parking(db.Model):
    """车位表"""
    __tablename__ = 'parkings'
    
    id = db.Column(db.String(10), primary_key=True)  # 车位号如'1001'
    number = db.Column(db.String(10), nullable=False)
    floor = db.Column(db.Integer, nullable=False, index=True)  # -1, -2, -3
    status = db.Column(db.String(20), default='available', index=True)  # available, purchasing, sold, unavailable
    price = db.Column(db.Numeric(10, 2))
    is_reserved = db.Column(db.Boolean, default=False)  # 内部预留
    favorite_count = db.Column(db.Integer, default=0)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # 关联关系
    favorites = db.relationship('Favorite', backref='parking', lazy='dynamic', cascade='all, delete-orphan')
    purchases = db.relationship('Purchase', backref='parking', lazy='dynamic', cascade='all, delete-orphan')
    
    def to_dict(self):
        return {
            'id': self.id,
            'number': self.number,
            'floor': self.floor,
            'status': self.status,
            'price': float(self.price) if self.price else None,
            'is_reserved': self.is_reserved,
            'favorite_count': self.favorite_count,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }
    
    def __repr__(self):
        return f'<Parking {self.number}>'

class Favorite(db.Model):
    """收藏表"""
    __tablename__ = 'favorites'
    
    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False, index=True)
    parking_id = db.Column(db.String(10), db.ForeignKey('parkings.id'), nullable=False, index=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    # 唯一约束
    __table_args__ = (db.UniqueConstraint('user_id', 'parking_id', name='unique_user_parking_favorite'),)
    
    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'parking_id': self.parking_id,
            'parking': self.parking.to_dict() if self.parking else None,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }
    
    def __repr__(self):
        return f'<Favorite {self.user_id}-{self.parking_id}>'

class Purchase(db.Model):
    """认购表"""
    __tablename__ = 'purchases'
    
    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False, index=True)
    parking_id = db.Column(db.String(10), db.ForeignKey('parkings.id'), nullable=False, index=True)
    status = db.Column(db.String(20), default='confirmed')  # confirmed, cancelled
    purchase_time = db.Column(db.DateTime, default=datetime.utcnow, index=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    # 唯一约束：每个用户只能认购一个车位，每个车位只能被一个用户认购
    __table_args__ = (
        db.UniqueConstraint('user_id', name='unique_user_purchase'),
        db.UniqueConstraint('parking_id', name='unique_parking_purchase')
    )
    
    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'parking_id': self.parking_id,
            'status': self.status,
            'parking': self.parking.to_dict() if self.parking else None,
            'user': self.user.to_dict() if self.user else None,
            'purchase_time': self.purchase_time.isoformat() if self.purchase_time else None,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }
    
    def __repr__(self):
        return f'<Purchase {self.user_id}-{self.parking_id}>'

class Admin(db.Model):
    """管理员表"""
    __tablename__ = 'admins'
    
    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    username = db.Column(db.String(50), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(255), nullable=False)
    name = db.Column(db.String(50), nullable=False)
    email = db.Column(db.String(100))
    is_active = db.Column(db.Boolean, default=True)
    last_login = db.Column(db.DateTime)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    def set_password(self, password):
        """设置密码"""
        self.password_hash = generate_password_hash(password, method='pbkdf2:sha256')
    
    def check_password(self, password):
        """验证密码"""
        return check_password_hash(self.password_hash, password)
    
    def to_dict(self):
        return {
            'id': self.id,
            'username': self.username,
            'name': self.name,
            'email': self.email,
            'is_active': self.is_active,
            'last_login': self.last_login.isoformat() if self.last_login else None,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }
    
    def __repr__(self):
        return f'<Admin {self.username}>'

class AdminLog(db.Model):
    """管理日志表"""
    __tablename__ = 'admin_logs'
    
    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), index=True)
    action = db.Column(db.String(50), nullable=False, index=True)
    data = db.Column(db.Text)  # JSON格式存储
    ip_address = db.Column(db.String(45))  # 支持IPv6
    created_at = db.Column(db.DateTime, default=datetime.utcnow, index=True)
    
    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'action': self.action,
            'data': self.data,
            'ip_address': self.ip_address,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }
    
    def __repr__(self):
        return f'<AdminLog {self.action}>'

class SystemSetting(db.Model):
    """系统设置表"""
    __tablename__ = 'system_settings'
    
    key = db.Column(db.String(50), primary_key=True)
    value = db.Column(db.Text, nullable=False)
    description = db.Column(db.Text)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    def to_dict(self):
        return {
            'key': self.key,
            'value': self.value,
            'description': self.description,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None
        }
    
    def __repr__(self):
        return f'<SystemSetting {self.key}>'