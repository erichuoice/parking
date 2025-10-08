#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
恒兆公馆车位开盘小程序 - 初始数据脚本
"""

import hashlib
from datetime import datetime
import random
from werkzeug.security import generate_password_hash

def init_data():
    """初始化数据"""
    from app import create_app
    
    app = create_app()
    
    with app.app_context():
        from extensions import db
        from models import User, Parking, Admin, SystemSetting
        
        # 清空现有数据
        db.drop_all()
        db.create_all()
        
        print("开始初始化数据...")
        
        # 1. 创建管理员账户
        admin = Admin(
            username='admin',
            password_hash=generate_password_hash('admin123', method='pbkdf2:sha256'),
            name='系统管理员',
            email='admin@example.com'
        )
        db.session.add(admin)
        
        # 2. 创建系统设置
        settings = [
            SystemSetting(key='app_name', value='恒兆公馆车位开盘小程序', description='应用名称'),
            SystemSetting(key='app_version', value='1.0.0', description='应用版本'),
            SystemSetting(key='contact_phone', value='400-888-8888', description='客服电话'),
            SystemSetting(key='company_name', value='恒兆公馆', description='公司名称'),
            SystemSetting(key='opening_time', value='2024-01-01 09:00:00', description='开盘时间'),
            SystemSetting(key='min_price', value='150000', description='最低价格'),
            SystemSetting(key='max_price', value='300000', description='最高价格')
        ]
        
        for setting in settings:
            db.session.add(setting)
        
        # 3. 创建测试用户
        test_users = [
            {
                'wechat_openid': 'test_openid_001',
                'name': '张先生',
                'phone': '13800138001',
                'id_card': '110101199001011001'
            },
            {
                'wechat_openid': 'test_openid_002', 
                'name': '李女士',
                'phone': '13800138002',
                'id_card': '110101199001011002'
            },
            {
                'wechat_openid': 'test_openid_003',
                'name': '王总',
                'phone': '13800138003',
                'id_card': '110101199001011003'
            }
        ]
        
        for user_data in test_users:
            user = User(**user_data)
            db.session.add(user)
        
        # 4. 创建车位数据
        floors = [-1, -2, -3]  # 地下楼层
        
        parking_list = []
        
        for i in range(1, 101):  # 创建100个车位
            floor = random.choice(floors)
            
            # 生成车位号和ID
            parking_number = f"{abs(floor)}{i:03d}"
            parking_id = parking_number
            
            # 随机生成车位属性
            base_price = random.randint(15, 30) * 10000
            
            # 根据楼层调整价格
            if floor == -1:
                price = base_price + 20000
            elif floor == -2:
                price = base_price + 10000
            else:
                price = base_price
            
            # 随机状态分布
            status_weights = [0.6, 0.25, 0.1, 0.05]  # available, purchasing, sold, unavailable
            status = random.choices(['available', 'purchasing', 'sold', 'unavailable'], weights=status_weights)[0]
            
            parking = Parking(
                id=parking_id,
                number=parking_number,
                floor=floor,
                price=price,
                status=status
            )
            
            parking_list.append(parking)
            db.session.add(parking)
        
        # 提交所有数据
        try:
            db.session.commit()
            print(f"数据初始化完成！")
            print(f"- 创建管理员账户: admin/admin123")
            print(f"- 创建系统设置: {len(settings)} 项")
            print(f"- 创建测试用户: {len(test_users)} 个")
            print(f"- 创建车位数据: {len(parking_list)} 个")
            
            # 统计车位状态
            status_count = {}
            for parking in parking_list:
                status_count[parking.status] = status_count.get(parking.status, 0) + 1
            
            print("车位状态分布:")
            for status, count in status_count.items():
                status_name = {
                    'available': '可售',
                    'purchasing': '认购中',
                    'sold': '已售出',
                    'unavailable': '暂不可售'
                }.get(status, status)
                print(f"  - {status_name}: {count} 个")
                
        except Exception as e:
            db.session.rollback()
            print(f"数据初始化失败: {e}")
            raise

if __name__ == '__main__':
    init_data()