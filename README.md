# 恒兆公馆车位开盘小程序

## 项目概述

恒兆公馆车位开盘小程序是一个完整的车位销售管理系统，包含微信小程序前端、Vue3管理后台和Flask后端API。

## 项目结构

```
parking/
├── backend/           # Flask后端API
├── admin/            # Vue3管理后台
├── miniprogram/      # 微信小程序
├── src/              # 主前端应用(Vue3)
└── README.md         # 项目说明文档
```

## 功能特性

### 微信小程序
- 用户登录注册
- 车位浏览和筛选
- 车位收藏功能
- 车位认购功能
- 个人中心管理
- 实时通信

### 管理后台
- 管理员登录
- 数据统计仪表板
- 用户管理
- 车位管理
- 销售数据报表
- 实时监控

### 后端API
- RESTful API设计
- JWT身份认证
- WebSocket实时通信
- SQLite数据库
- 完整的业务逻辑

## 技术栈

### 后端
- Flask 2.3.3
- Flask-SQLAlchemy
- Flask-JWT-Extended
- Flask-SocketIO
- SQLite数据库

### 前端
- Vue 3
- Vite
- Element Plus
- TypeScript
- Tailwind CSS

### 小程序
- 微信小程序原生开发
- WebSocket实时通信

## 快速开始

### 1. 后端启动

```bash
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
python init_db.py  # 初始化数据库
python app.py      # 启动后端服务
```

后端服务将在 http://localhost:5001 启动

### 2. 管理后台启动

```bash
cd admin
npm install
npm run dev
```

管理后台将在 http://localhost:3000 启动

### 3. 主前端应用启动

```bash
npm install
npm run dev
```

主前端应用将在 http://localhost:4000 启动

## 默认账户

### 管理员账户
- 用户名: admin
- 密码: admin123

### 测试用户
- 手机号: 13800138000
- 密码: 123456

## API文档

### 认证接口
- POST /api/auth/register - 用户注册
- POST /api/auth/login - 用户登录

### 车位接口
- GET /api/parking/list - 获取车位列表
- POST /api/parking/favorites - 收藏车位
- DELETE /api/parking/favorites/{id} - 取消收藏
- POST /api/parking/purchase - 认购车位

### 管理接口
- POST /api/admin/login - 管理员登录
- GET /api/admin/stats - 获取统计数据
- GET /api/admin/users - 用户管理
- GET /api/admin/parkings - 车位管理

## WebSocket事件

### 客户端事件
- connect - 连接服务器
- authenticate - 身份认证
- join_floor - 加入楼层房间
- get_online_stats - 获取在线统计

### 服务器事件
- parking_status_update - 车位状态更新
- purchase_countdown - 认购倒计时
- system_notification - 系统通知
- online_stats - 在线统计更新

## 数据库设计

### 主要表结构
- users - 用户表
- parkings - 车位表
- favorites - 收藏表
- purchases - 认购表
- admins - 管理员表
- system_settings - 系统设置表

## 部署说明

### 生产环境部署

1. 后端部署
   - 使用 Gunicorn + Nginx
   - 配置 SSL 证书
   - 设置环境变量

2. 前端部署
   - 构建生产版本: `npm run build`
   - 部署到静态文件服务器

3. 小程序发布
   - 配置服务器域名
   - 提交微信审核

### 环境变量配置

```bash
# 后端环境变量
FLASK_ENV=production
SECRET_KEY=your-secret-key
JWT_SECRET_KEY=your-jwt-secret
DATABASE_URL=sqlite:///database.db

# 前端环境变量
VITE_API_URL=https://your-api-domain.com
VITE_SOCKET_URL=https://your-socket-domain.com
```

## 开发指南

### 代码规范
- 使用 ESLint 和 Prettier
- 遵循 Vue 3 Composition API
- TypeScript 类型安全

### 测试
- 单元测试: Jest
- API测试: 使用 curl 或 Postman
- 前端测试: Vitest

## 常见问题

### Q: 后端启动失败
A: 检查 Python 版本和依赖安装，确保使用 Python 3.8+

### Q: WebSocket 连接失败
A: 检查后端服务是否正常运行，确认端口配置正确

### Q: 小程序无法连接后端
A: 检查小程序配置中的服务器域名设置

## 许可证

本项目仅供学习和开发使用。

## 联系方式

如有问题请联系开发团队。