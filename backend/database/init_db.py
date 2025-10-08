#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
数据库初始化脚本
用于创建数据库表和初始化基础数据
"""

import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app import create_app
from app.models import db, Parking, Admin, SystemSetting
from werkzeug.security import generate_password_hash

def init_parking_data():
    """初始化车位数据"""
    print("正在初始化车位数据...")
    
    # 负一层车位 (1001-1089，5个不可售)
    unavailable_parkings = ['1085', '1086', '1087', '1088', '1089']
    
    for i in range(1001, 1090):
        parking_id = str(i)
        is_unavailable = parking_id in unavailable_parkings
        
        parking = Parking(
            id=parking_id,
            number=parking_id,
            floor=-1,
            status='unavailable' if is_unavailable else 'available',
            price=300000.00,  # 30万
            is_reserved=is_unavailable
        )
        db.session.add(parking)
    
    # 负二层车位 (2001-2100，5个不可售)
    unavailable_parkings_2 = ['2096', '2097', '2098', '2099', '2100']
    
    for i in range(2001, 2101):
        parking_id = str(i)
        is_unavailable = parking_id in unavailable_parkings_2
        
        parking = Parking(
            id=parking_id,
            number=parking_id,
            floor=-2,
            status='unavailable' if is_unavailable else 'available',
            price=280000.00,  # 28万
            is_reserved=is_unavailable
        )
        db.session.add(parking)
    
    # 负三层车位 (3001-3100，5个不可售)
    unavailable_parkings_3 = ['3096', '3097', '3098', '3099', '3100']
    
    for i in range(3001, 3101):
        parking_id = str(i)
        is_unavailable = parking_id in unavailable_parkings_3
        
        parking = Parking(
            id=parking_id,
            number=parking_id,
            floor=-3,
            status='unavailable' if is_unavailable else 'available',
            price=260000.00,  # 26万
            is_reserved=is_unavailable
        )
        db.session.add(parking)
    
    print(f"已创建 {289} 个车位（包含 15 个不可售车位）")

def init_admin_data():
    """初始化管理员数据"""
    print("正在初始化管理员数据...")
    
    # 创建默认管理员
    admin = Admin(
        username='admin',
        name='系统管理员',
        email='admin@parking.com',
        is_active=True
    )
    admin.set_password('admin123')  # 默认密码
    db.session.add(admin)
    
    print("已创建默认管理员账户: admin / admin123")

def init_system_settings():
    """初始化系统设置"""
    print("正在初始化系统设置...")
    
    settings = [
        ('opening_time', '2025-10-01 09:00:00', '开盘时间'),
        ('closing_time', '2025-10-01 09:30:00', '开盘结束时间'),
        ('test_mode', 'false', '测试模式开关'),
        ('max_favorites', '5', '最大收藏数量'),
        ('purchase_timeout', '15', '认购确认超时时间(秒)'),
        ('wechat_app_id', '', '微信小程序AppID'),
        ('wechat_app_secret', '', '微信小程序AppSecret')
    ]
    
    for key, value, description in settings:
        setting = SystemSetting(
            key=key,
            value=value,
            description=description
        )
        db.session.add(setting)
    
    print(f"已创建 {len(settings)} 个系统设置项")

def main():
    """主函数"""
    print("开始初始化数据库...")
    
    app, _ = create_app()
    
    with app.app_context():
        # 删除所有表
        print("正在删除现有表...")
        db.drop_all()
        
        # 创建所有表
        print("正在创建数据库表...")
        db.create_all()
        
        # 初始化数据
        init_parking_data()
        init_admin_data()
        init_system_settings()
        
        # 提交事务
        try:
            db.session.commit()
            print("\n数据库初始化完成！")
            print("\n统计信息:")
            print(f"- 车位总数: {Parking.query.count()}")
            print(f"- 可售车位: {Parking.query.filter_by(status='available').count()}")
            print(f"- 不可售车位: {Parking.query.filter_by(status='unavailable').count()}")
            print(f"- 管理员账户: {Admin.query.count()}")
            print(f"- 系统设置: {SystemSetting.query.count()}")
            print("\n默认管理员账户: admin / admin123")
            
        except Exception as e:
            db.session.rollback()
            print(f"数据库初始化失败: {e}")
            return False
    
    return True

if __name__ == '__main__':
    success = main()
    sys.exit(0 if success else 1)