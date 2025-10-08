#!/bin/bash

# 恒兆公馆车位开盘小程序部署脚本

echo "开始部署恒兆公馆车位开盘小程序..."

# 检查Node.js环境
if ! command -v node &> /dev/null; then
    echo "错误: Node.js 未安装"
    exit 1
fi

# 检查Python环境
if ! command -v python3 &> /dev/null; then
    echo "错误: Python3 未安装"
    exit 1
fi

echo "环境检查通过"

# 后端部署
echo "部署后端服务..."
cd backend

# 创建虚拟环境
if [ ! -d "venv" ]; then
    python3 -m venv venv
fi

# 激活虚拟环境
source venv/bin/activate

# 安装依赖
pip install -r requirements.txt

# 初始化数据库
if [ ! -f "database.db" ]; then
    echo "初始化数据库..."
    python init_db.py
fi

echo "后端部署完成"

# 返回根目录
cd ..

# 已移除根目录前端部署步骤，前端统一在 admin 目录进行开发与构建

# 管理后台部署
echo "部署管理后台..."
cd admin

# 安装依赖
npm install

# 构建生产版本
npm run build

echo "管理后台部署完成"

# 返回根目录
cd ..

echo "所有服务部署完成！"
echo ""
echo "启动服务:"
echo "1. 后端服务: cd backend && source venv/bin/activate && python app.py"
echo "2. 管理后台: cd admin && npm run dev"
echo ""
echo "访问地址:"
echo "- 后端API: http://localhost:5001"
echo "- 管理后台: http://localhost:3000"
echo ""
echo "默认账户:"
echo "- 管理员: admin / admin123"
echo "- 测试用户: 13800138000 / 123456"