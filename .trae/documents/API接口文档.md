# 恒兆公馆车位开盘小程序 API 接口文档

## 1. 接口概述

本文档描述了恒兆公馆车位开盘小程序的后端API接口，包括认证、管理员、车位管理、仪表板等模块的详细接口说明。

### 1.1 基础信息
- **基础URL**: `http://localhost:5001/api`
- **认证方式**: JWT Bearer Token
- **数据格式**: JSON
- **字符编码**: UTF-8

### 1.2 通用响应格式
```json
{
  "success": true,
  "message": "操作成功",
  "data": {},
  "code": 200
}
```

### 1.3 错误码说明
| 错误码 | 说明 |
|--------|------|
| 200 | 请求成功 |
| 400 | 请求参数错误 |
| 401 | 未授权或token无效 |
| 403 | 权限不足 |
| 404 | 资源不存在 |
| 500 | 服务器内部错误 |

## 2. 认证模块 (auth)

### 2.1 用户注册
**接口路径**: `POST /api/auth/register`

**请求参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| phone | string | 是 | 手机号 |
| password | string | 是 | 密码 |
| name | string | 否 | 姓名 |
| id_card | string | 否 | 身份证号 |

**请求示例**:
```json
{
  "phone": "13800138000",
  "password": "123456",
  "name": "张三",
  "id_card": "110101199001011234"
}
```

**响应示例**:
```json
{
  "success": true,
  "message": "注册成功",
  "token": "eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9...",
  "user": {
    "id": 1,
    "phone": "13800138000",
    "name": "张三",
    "created_at": "2024-01-01T00:00:00"
  },
  "expires_in": 3600
}
```

### 2.2 用户登录
**接口路径**: `POST /api/auth/login`

**请求参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| phone | string | 是 | 手机号 |
| password | string | 是 | 密码 |

**请求示例**:
```json
{
  "phone": "13800138000",
  "password": "123456"
}
```

**响应示例**:
```json
{
  "success": true,
  "message": "登录成功",
  "token": "eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9...",
  "user": {
    "id": 1,
    "phone": "13800138000",
    "name": "张三",
    "last_login": "2024-01-01T00:00:00"
  },
  "expires_in": 3600
}
```

### 2.3 微信小程序登录
**接口路径**: `POST /api/auth/wechat-login`

**请求参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| code | string | 是 | 微信授权码 |
| phone | string | 是 | 手机号 |
| name | string | 否 | 姓名 |
| id_card | string | 否 | 身份证号 |

### 2.4 管理员登录
**接口路径**: `POST /api/auth/admin-login`

**请求参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| username | string | 是 | 用户名 |
| password | string | 是 | 密码 |

**请求示例**:
```json
{
  "username": "admin",
  "password": "admin123"
}
```

**响应示例**:
```json
{
  "success": true,
  "message": "登录成功",
  "token": "eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9...",
  "admin": {
    "id": 1,
    "username": "admin",
    "name": "管理员",
    "last_login": "2024-01-01T00:00:00"
  },
  "expires_in": 3600
}
```

### 2.5 获取用户信息
**接口路径**: `GET /api/auth/profile`

**认证要求**: Bearer Token

**响应示例**:
```json
{
  "success": true,
  "code": 200,
  "data": {
    "id": 1,
    "phone": "13800138000",
    "name": "张三",
    "created_at": "2024-01-01T00:00:00"
  },
  "user_type": "customer"
}
```

### 2.6 验证Token
**接口路径**: `POST /api/auth/verify-token`

**认证要求**: Bearer Token

### 2.7 刷新Token
**接口路径**: `POST /api/auth/refresh`

**认证要求**: Bearer Token (可选)

**响应示例**:
```json
{
  "success": true,
  "code": 200,
  "data": {
    "access_token": "eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9...",
    "token_type": "Bearer",
    "expires_in": 3600
  }
}
```

## 3. 车位模块 (parking)

### 3.1 获取车位列表
**接口路径**: `GET /api/parking/list`

**请求参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| floor | int | 否 | 楼层筛选 |
| status | string | 否 | 状态筛选 (available/sold/unavailable) |
| page | int | 否 | 页码，默认1 |
| per_page | int | 否 | 每页数量，默认50 |

**请求示例**:
```
GET /api/parking/list?floor=-1&status=available&page=1&per_page=20
```

**响应示例**:
```json
{
  "success": true,
  "data": {
    "parkings": [
      {
        "id": "P001",
        "number": "B1-001",
        "floor": -1,
        "price": 150000,
        "status": "available",
        "area": 12.5,
        "favorite_count": 3
      }
    ],
    "pagination": {
      "page": 1,
      "per_page": 20,
      "total": 100,
      "pages": 5,
      "has_prev": false,
      "has_next": true
    },
    "statistics": {
      "total": 100,
      "available": 80,
      "sold": 15,
      "unavailable": 5
    }
  }
}
```

### 3.2 获取车位详情
**接口路径**: `GET /api/parking/{parking_id}`

**路径参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| parking_id | string | 是 | 车位ID |

**响应示例**:
```json
{
  "success": true,
  "data": {
    "id": "P001",
    "number": "B1-001",
    "floor": -1,
    "price": 150000,
    "status": "available",
    "area": 12.5,
    "description": "地下一层，靠近电梯",
    "favorite_count": 3,
    "created_at": "2024-01-01T00:00:00"
  }
}
```

### 3.3 添加收藏
**接口路径**: `POST /api/parking/favorites`

**认证要求**: Bearer Token

**请求参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| parking_id | string | 是 | 车位ID |

**请求示例**:
```json
{
  "parking_id": "P001"
}
```

### 3.4 取消收藏
**接口路径**: `DELETE /api/parking/favorites/{parking_id}`

**认证要求**: Bearer Token

**路径参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| parking_id | string | 是 | 车位ID |

## 4. 管理员模块 (admin)

### 4.1 获取仪表板数据
**接口路径**: `GET /api/admin/dashboard`

**认证要求**: Bearer Token (管理员)

**响应示例**:
```json
{
  "success": true,
  "data": {
    "user_stats": {
      "total": 1000,
      "today": 15
    },
    "parking_stats": {
      "total": 200,
      "available": 150,
      "sold": 45,
      "unavailable": 5,
      "sold_rate": 22.5
    },
    "favorite_stats": {
      "total": 500,
      "today": 20
    },
    "purchase_stats": {
      "total": 45,
      "today": 3
    },
    "floor_stats": [
      {
        "floor": -1,
        "total": 50,
        "available": 40,
        "sold": 10,
        "sold_rate": 20.0
      }
    ],
    "recent_activities": [
      {
        "type": "purchase",
        "user_name": "张三",
        "parking_number": "B1-001",
        "time": "2024-01-01T00:00:00"
      }
    ]
  }
}
```

### 4.2 获取用户列表
**接口路径**: `GET /api/admin/users`

**认证要求**: Bearer Token (管理员)

**请求参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| page | int | 否 | 页码，默认1 |
| per_page | int | 否 | 每页数量，默认20 |
| search | string | 否 | 搜索关键词 |

### 4.3 获取车位列表 (管理员)
**接口路径**: `GET /api/admin/parking`

**认证要求**: Bearer Token (管理员)

**请求参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| page | int | 否 | 页码，默认1 |
| per_page | int | 否 | 每页数量，默认50 |
| floor | int | 否 | 楼层筛选 |
| status | string | 否 | 状态筛选 |
| search | string | 否 | 搜索关键词 |

### 4.4 新增车位
**接口路径**: `POST /api/admin/parking`

**认证要求**: Bearer Token (管理员)

**请求参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| number | string | 是 | 车位编号 |
| floor | int | 是 | 楼层 |
| price | float | 是 | 价格 |
| area | float | 否 | 面积 |
| description | string | 否 | 描述 |
| status | string | 否 | 状态，默认available |

### 4.5 获取车位详情 (管理员)
**接口路径**: `GET /api/admin/parking/{parking_id}`

**认证要求**: Bearer Token (管理员)

### 4.6 更新车位
**接口路径**: `PUT /api/admin/parking/{parking_id}`

**认证要求**: Bearer Token (管理员)

### 4.7 获取车位统计
**接口路径**: `GET /api/admin/parking/stats`

**认证要求**: Bearer Token (管理员)

**响应示例**:
```json
{
  "success": true,
  "data": {
    "total": 200,
    "available": 150,
    "sold": 45,
    "unavailable": 5
  }
}
```

### 4.8 导出车位数据
**接口路径**: `GET /api/admin/parking/export`

**认证要求**: Bearer Token (管理员)

**请求参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| floor | int | 否 | 楼层筛选 |
| status | string | 否 | 状态筛选 |

**响应**: CSV文件下载

### 4.9 获取操作日志
**接口路径**: `GET /api/admin/logs`

**认证要求**: Bearer Token (管理员)

**请求参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| page | int | 否 | 页码，默认1 |
| per_page | int | 否 | 每页数量，默认20 |

## 5. 仪表板模块 (dashboard)

### 5.1 获取用户增长趋势
**接口路径**: `GET /api/dashboard/user-growth`

**认证要求**: Bearer Token (管理员)

**请求参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| period | string | 否 | 时间周期 (7d/30d/90d)，默认7d |

**响应示例**:
```json
{
  "success": true,
  "data": [
    {
      "date": "2024-01-01",
      "count": 15
    },
    {
      "date": "2024-01-02",
      "count": 20
    }
  ]
}
```

### 5.2 获取销售趋势
**接口路径**: `GET /api/dashboard/sales-trend`

**认证要求**: Bearer Token (管理员)

**请求参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| period | string | 否 | 时间周期 (7d/30d/90d)，默认7d |

### 5.3 获取车位状态分布
**接口路径**: `GET /api/dashboard/parking-distribution`

**认证要求**: Bearer Token (管理员)

**响应示例**:
```json
{
  "success": true,
  "data": [
    {
      "name": "可售",
      "value": 150,
      "status": "available"
    },
    {
      "name": "已售",
      "value": 45,
      "status": "sold"
    },
    {
      "name": "不可售",
      "value": 5,
      "status": "unavailable"
    }
  ]
}
```

### 5.4 获取楼层销售情况
**接口路径**: `GET /api/dashboard/floor-sales`

**认证要求**: Bearer Token (管理员)

**响应示例**:
```json
{
  "success": true,
  "data": [
    {
      "floor": "B1",
      "total": 50,
      "sold": 10,
      "available": 40,
      "sold_rate": 20.0
    }
  ]
}
```

## 6. 认证说明

### 6.1 Token使用
所有需要认证的接口都需要在请求头中携带JWT Token：

```
Authorization: Bearer eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9...
```

### 6.2 权限级别
- **无需认证**: 车位列表、车位详情等公开接口
- **用户认证**: 收藏相关接口
- **管理员认证**: 所有admin和dashboard模块接口

### 6.3 Token刷新
当Token即将过期时，可以调用 `/api/auth/refresh` 接口获取新的Token，避免用户重新登录。

## 7. 错误处理

### 7.1 常见错误响应
```json
{
  "success": false,
  "message": "错误描述",
  "code": 400
}
```

### 7.2 认证错误
```json
{
  "success": false,
  "message": "Token无效，请重新登录",
  "code": 401
}
```

### 7.3 权限错误
```json
{
  "success": false,
  "message": "需要管理员权限",
  "code": 403
}
```

## 8. 开发环境配置

### 8.1 服务器信息
- **后端服务**: http://localhost:5001
- **前端管理后台**: http://localhost:3000
- **WebSocket端口**: 5001

### 8.2 默认管理员账户
- **用户名**: admin
- **密码**: admin123

### 8.3 数据库
项目使用SQLite数据库，数据文件位于 `backend/parking.db`

---

**文档版本**: v1.0  
**更新时间**: 2024-01-01  
**维护人员**: 开发团队