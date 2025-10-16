# -*- coding: utf-8 -*-
"""
恒兆公馆车位开盘小程序 - 数据库初始化脚本
"""

import os
import sys
from datetime import datetime
import hashlib
import secrets

# 添加项目根目录到Python路径
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app import create_app
from models import db, User, Parking, Admin, SystemSetting

def init_database():
    """初始化数据库"""
    app = create_app()
    
    with app.app_context():
        try:
            # 删除所有表（如果存在）
            print("正在删除现有表...")
            db.drop_all()
            
            # 创建所有表
            print("正在创建数据库表...")
            db.create_all()
            
            # 插入初始数据
            print("正在插入初始数据...")
            insert_initial_data()
            
            print("数据库初始化完成！")
            
        except Exception as e:
            print(f"数据库初始化失败: {str(e)}")
            db.session.rollback()
            raise

def insert_initial_data():
    """插入初始数据"""
    
    # 1. 创建管理员账户
    print("创建管理员账户...")
    admin = Admin(
        username='admin',
        name='系统管理员',
        email='admin@hengzhao.com',
        is_active=True
    )
    admin.set_password('admin123')  # 使用模型的方法来设置密码
    db.session.add(admin)
    
    # 2. 创建系统设置
    print("创建系统设置...")
    system_settings = [
        {
            'key': 'sale_status',
            'value': 'not_started',
            'description': '销售状态: not_started(未开始), preview(预览), selling(销售中), ended(已结束)'
        },
        {
            'key': 'sale_start_time',
            'value': '2024-01-01 10:00:00',
            'description': '正式开盘时间'
        },
        {
            'key': 'preview_start_time',
            'value': '2024-01-01 09:00:00',
            'description': '预览开始时间'
        },
        {
            'key': 'purchase_timeout',
            'value': '15',
            'description': '认购超时时间（秒）'
        },
        {
            'key': 'max_favorites',
            'value': '10',
            'description': '最大收藏数量'
        },
        {
            'key': 'contact_phone',
            'value': '400-888-8888',
            'description': '客服电话'
        },
        {
            'key': 'contact_address',
            'value': '恒兆公馆销售中心',
            'description': '联系地址'
        },
        {
            'key': 'wechat_appid',
            'value': 'your_wechat_appid',
            'description': '微信小程序AppID'
        },
        {
            'key': 'wechat_secret',
            'value': 'your_wechat_secret',
            'description': '微信小程序Secret'
        }
    ]
    
    for setting_data in system_settings:
        setting = SystemSetting(**setting_data)
        db.session.add(setting)
    
    # 3. 创建车位数据
    print("创建车位数据...")
    create_parking_data()
    
    # 提交所有更改
    db.session.commit()
    print("初始数据插入完成！")

def create_parking_data():
    """创建车位数据"""
    
    # 根据需求文档，总共289个车位，分布在B1-B3三层
    # B1层：100个车位
    # B2层：100个车位  
    # B3层：89个车位
    
    parking_data = []
    
    # B1层车位 (1-100)
    print("创建B1层车位...")
    for i in range(1, 101):
        # 设置一些车位为不可售（根据需求文档的不可售车位）
        is_unavailable = i in [15, 16, 45, 46, 75, 76]  # 示例不可售车位
        status = 'unavailable' if is_unavailable else 'available'
        
        parking = Parking(
            id=f'B1-{i:03d}',
            number=f'{i:03d}',
            floor=-1,  # B1层用-1表示
            price=180000,  # 18万元
            status=status,
            is_reserved=False
        )
        parking_data.append(parking)
    
    # B2层车位 (1-100)
    print("创建B2层车位...")
    for i in range(1, 101):
        # 设置一些车位为不可售
        is_unavailable = i in [20, 21, 50, 51, 80, 81]  # 示例不可售车位
        status = 'unavailable' if is_unavailable else 'available'
        
        parking = Parking(
            id=f'B2-{i:03d}',
            number=f'{i:03d}',
            floor=-2,  # B2层用-2表示
            price=175000,  # 17.5万元
            status=status,
            is_reserved=False
        )
        parking_data.append(parking)
    
    # B3层车位 (1-89)
    print("创建B3层车位...")
    for i in range(1, 90):
        # 设置一些车位为不可售
        is_unavailable = i in [25, 26, 55, 56]  # 示例不可售车位
        status = 'unavailable' if is_unavailable else 'available'
        
        parking = Parking(
            id=f'B3-{i:03d}',
            number=f'{i:03d}',
            floor=-3,  # B3层用-3表示
            price=170000,  # 17万元
            status=status,
            is_reserved=False
        )
        parking_data.append(parking)
    
    # 批量插入车位数据
    print(f"插入 {len(parking_data)} 个车位...")
    db.session.add_all(parking_data)
    
    print(f"车位数据创建完成，总计: {len(parking_data)} 个车位")
    print(f"B1层: 100个车位 (可售: {100 - 6}个)")
    print(f"B2层: 100个车位 (可售: {100 - 6}个)")
    print(f"B3层: 89个车位 (可售: {89 - 4}个)")
    print(f"总计可售车位: {289 - 16} 个")

def create_test_users():
    """创建测试用户（可选）"""
    print("创建测试用户...")

    test_users = [
        {
            'wechat_openid': 'test_openid_001',
            'name': '张三',
            'phone': '13800138001',
            'id_card': '110101199001011234'
        },
        {
            'wechat_openid': 'test_openid_002',
            'name': '李四',
            'phone': '13800138002',
            'id_card': '110101199002021234'
        },
        {
            'wechat_openid': 'test_openid_003',
            'name': '王五',
            'phone': '13800138003',
            'id_card': '110101199003031234'
        },
        {
            'wechat_openid': 'oGuQ_11HlIc5YEQGO8k8ekcFgLFg',
            'name': 'aaa',
            'phone': '18826089728',
            'id_card': '110101199004071234'
        }
    ]

    for user_data in test_users:
        user = User(
            wechat_openid=user_data['wechat_openid'],
            name=user_data['name'],
            phone=user_data['phone'],
            id_card=user_data['id_card'],
            is_active=True,
            created_at=datetime.utcnow(),
            updated_at=datetime.utcnow()
        )
        db.session.add(user)

    db.session.commit()
    print(f"创建了 {len(test_users)} 个测试用户")

def reset_database():
    """重置数据库（危险操作）"""
    app = create_app()
    
    with app.app_context():
        try:
            print("警告：即将重置数据库，所有数据将被删除！")
            response = input("确认继续？(yes/no): ")
            
            if response.lower() == 'yes':
                init_database()
                print("数据库重置完成！")
            else:
                print("操作已取消")
                
        except Exception as e:
            print(f"数据库重置失败: {str(e)}")
            raise

if __name__ == '__main__':
    import argparse
    
    parser = argparse.ArgumentParser(description='数据库初始化脚本')
    parser.add_argument('--reset', action='store_true', help='重置数据库')
    parser.add_argument('--test-users', action='store_true', help='创建测试用户')
    
    args = parser.parse_args()
    
    if args.reset:
        reset_database()
    else:
        init_database()
        
        if args.test_users:
            app = create_app()
            with app.app_context():
                create_test_users()