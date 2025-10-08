from flask_sqlalchemy import SQLAlchemy
from datetime import datetime
from werkzeug.security import generate_password_hash, check_password_hash

db = SQLAlchemy()

class User(db.Model):
    __tablename__ = 'users'
    
    id = db.Column(db.Integer, primary_key=True)
    phone = db.Column(db.String(20), unique=True, nullable=False)
    id_card = db.Column(db.String(20), unique=True, nullable=False)
    name = db.Column(db.String(50), nullable=False)
    wechat_openid = db.Column(db.String(100), unique=True)
    is_active = db.Column(db.Boolean, default=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # 关系
    favorites = db.relationship('Favorite', backref='user', lazy=True, cascade='all, delete-orphan')
    purchases = db.relationship('Purchase', backref='user', lazy=True, cascade='all, delete-orphan')
    
    def to_dict(self):
        return {
            'id': self.id,
            'phone': self.phone,
            'name': self.name,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }

class Parking(db.Model):
    __tablename__ = 'parkings'
    
    id = db.Column(db.String(10), primary_key=True)  # 车位号如'1001'
    number = db.Column(db.String(10), nullable=False)
    floor = db.Column(db.Integer, nullable=False)  # -1, -2, -3
    status = db.Column(db.String(20), default='available')  # available, purchasing, sold, unavailable
    price = db.Column(db.Numeric(10, 2))
    is_reserved = db.Column(db.Boolean, default=False)  # 内部预留
    favorite_count = db.Column(db.Integer, default=0)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # 关系
    favorites = db.relationship('Favorite', backref='parking', lazy=True, cascade='all, delete-orphan')
    purchases = db.relationship('Purchase', backref='parking', lazy=True, cascade='all, delete-orphan')
    
    def to_dict(self):
        return {
            'id': self.id,
            'number': self.number,
            'floor': self.floor,
            'status': self.status,
            'price': float(self.price) if self.price else None,
            'is_reserved': self.is_reserved,
            'favorite_count': self.favorite_count
        }

class Favorite(db.Model):
    __tablename__ = 'favorites'
    
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    parking_id = db.Column(db.String(10), db.ForeignKey('parkings.id'), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    __table_args__ = (db.UniqueConstraint('user_id', 'parking_id'),)
    
    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'parking_id': self.parking_id,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'parking': self.parking.to_dict() if self.parking else None
        }

class Purchase(db.Model):
    __tablename__ = 'purchases'
    
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    parking_id = db.Column(db.String(10), db.ForeignKey('parkings.id'), nullable=False)
    status = db.Column(db.String(20), default='confirmed')  # confirmed, cancelled
    purchase_time = db.Column(db.DateTime, default=datetime.utcnow)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    __table_args__ = (
        db.UniqueConstraint('user_id'),  # 每个用户只能认购一个车位
        db.UniqueConstraint('parking_id'),  # 每个车位只能被一个用户认购
    )
    
    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'parking_id': self.parking_id,
            'status': self.status,
            'purchase_time': self.purchase_time.isoformat() if self.purchase_time else None,
            'parking': self.parking.to_dict() if self.parking else None
        }

class Admin(db.Model):
    __tablename__ = 'admins'
    
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(50), unique=True, nullable=False)
    password_hash = db.Column(db.String(255), nullable=False)
    name = db.Column(db.String(50), nullable=False)
    email = db.Column(db.String(100))
    is_active = db.Column(db.Boolean, default=True)
    last_login = db.Column(db.DateTime)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    def set_password(self, password):
        self.password_hash = generate_password_hash(password)
    
    def check_password(self, password):
        return check_password_hash(self.password_hash, password)
    
    def to_dict(self):
        return {
            'id': self.id,
            'username': self.username,
            'name': self.name,
            'email': self.email,
            'last_login': self.last_login.isoformat() if self.last_login else None
        }

class AdminLog(db.Model):
    __tablename__ = 'admin_logs'
    
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'))
    action = db.Column(db.String(50), nullable=False)
    data = db.Column(db.Text)  # JSON格式存储
    ip_address = db.Column(db.String(45))  # 支持IPv6
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
class SystemSetting(db.Model):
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