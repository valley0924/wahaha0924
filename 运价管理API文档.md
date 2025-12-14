# 运价管理API文档

## 概述

运价管理模块提供合同价格数据的完整CRUD操作，包括Excel批量导入、分页查询、详情查看、更新和删除功能。

## 数据库表结构

### freight_price_base 表

```sql
CREATE TABLE freight_price_base (
    id INT AUTO_INCREMENT PRIMARY KEY COMMENT '主键ID',
    route_code VARCHAR(20) NOT NULL UNIQUE COMMENT '路线代码，唯一非空',
    route_desc VARCHAR(50) NULL COMMENT '线路描述，允许为空',
    price_5t_below DECIMAL(10,2) NOT NULL COMMENT '5吨以下运价',
    price_9t_below DECIMAL(10,2) NOT NULL COMMENT '9吨以下运价',
    price_12t_below DECIMAL(10,2) NOT NULL COMMENT '12吨以下运价',
    price_22t_below DECIMAL(10,2) NOT NULL COMMENT '22吨以下运价',
    price_22t_above DECIMAL(10,2) NULL COMMENT '22吨以上运价，允许为空',
    create_time DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    update_time DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='运价基础资料表';

CREATE UNIQUE INDEX idx_route_code ON freight_price_base(route_code);
```

## API接口

### 1. Excel批量导入接口

**接口地址：** `POST /api/freight/import`

**请求方式：** `POST` (multipart/form-data)

**请求参数：**
- `file`: Excel文件 (.xlsx 或 .xls)，最大10MB

**Excel模板格式：**
| 路线代码 | 线路描述 | 5吨以下运价 | 9吨以下运价 | 12吨以下运价 | 22吨以下运价 | 22吨以上运价 |
|---------|---------|------------|------------|-------------|-------------|-------------|
| MF0046 | 安溪县 | 264.52 | 264.52 | 264.52 | 241.18 | 233.4 |

**字段映射：**
- 支持中文表头：路线代码、线路描述、5吨以下运价、9吨以下运价、12吨以下运价、22吨以下运价、22吨以上运价
- 支持英文表头：route_code、route_desc、price_5t_below、price_9t_below、price_12t_below、price_22t_below、price_22t_above

**响应示例：**
```json
{
  "success": true,
  "message": "导入完成: 新增 10 条, 更新 5 条, 错误 2 条",
  "data": {
    "statistics": {
      "total": 17,
      "inserted": 10,
      "updated": 5,
      "errors": 2,
      "successRate": "88.24%"
    },
    "errors": [
      "第15行：路线代码不能为空",
      "第17行：运价格式错误，需为数字且保留 2 位小数"
    ]
  },
  "timestamp": "2025-12-14T11:58:30.000Z"
}
```

### 2. 分页查询接口

**接口地址：** `GET /api/freight/list`

**请求方式：** `GET`

**请求参数：**
- `page`: 页码，默认1
- `limit`: 每页条数，默认20，最大100
- `search`: 搜索关键词（路线代码或线路描述模糊搜索）
- `minPrice`: 最低运价筛选
- `maxPrice`: 最高运价筛选
- `priceType`: 运价类型筛选，默认price_5t_below

**响应示例：**
```json
{
  "success": true,
  "message": "成功获取 20 条运价数据",
  "data": {
    "records": [
      {
        "id": 1,
        "route_code": "MF0046",
        "route_desc": "安溪县",
        "price_5t_below": 264.52,
        "price_9t_below": 264.52,
        "price_12t_below": 264.52,
        "price_22t_below": 241.18,
        "price_22t_above": 233.4,
        "create_time": "2025-12-14T03:30:00.000Z",
        "update_time": "2025-12-14T03:30:00.000Z"
      }
    ],
    "pagination": {
      "currentPage": 1,
      "totalPages": 5,
      "totalRecords": 100,
      "recordsPerPage": 20,
      "hasNextPage": true,
      "hasPrevPage": false
    },
    "filters": {
      "search": "",
      "minPrice": null,
      "maxPrice": null,
      "priceType": "price_5t_below"
    }
  },
  "timestamp": "2025-12-14T11:58:30.000Z"
}
```

### 3. 详情查询接口

**接口地址：** `GET /api/freight/:route_code`

**请求方式：** `GET`

**路径参数：**
- `route_code`: 路线代码

**响应示例：**
```json
{
  "success": true,
  "message": "运价数据获取成功",
  "data": {
    "id": 1,
    "route_code": "MF0046",
    "route_desc": "安溪县",
    "price_5t_below": 264.52,
    "price_9t_below": 264.52,
    "price_12t_below": 264.52,
    "price_22t_below": 241.18,
    "price_22t_above": 233.4,
    "create_time": "2025-12-14T03:30:00.000Z",
    "update_time": "2025-12-14T03:30:00.000Z"
  },
  "timestamp": "2025-12-14T11:58:30.000Z"
}
```

### 4. 删除接口

**接口地址：** `DELETE /api/freight/:route_code`

**请求方式：** `DELETE`

**路径参数：**
- `route_code`: 路线代码

**响应示例：**
```json
{
  "success": true,
  "message": "运价数据删除成功",
  "data": {
    "deletedRouteCode": "MF0046",
    "routeDesc": "安溪县",
    "affectedRows": 1
  },
  "timestamp": "2025-12-14T11:58:30.000Z"
}
```

### 5. 更新接口

**接口地址：** `PUT /api/freight/:route_code`

**请求方式：** `PUT`

**路径参数：**
- `route_code`: 路线代码

**请求体：**
```json
{
  "route_desc": "安溪县（更新）",
  "price_5t_below": 280.00,
  "price_22t_above": 250.00
}
```

**响应示例：**
```json
{
  "success": true,
  "message": "运价数据更新成功",
  "data": {
    "updatedRouteCode": "MF0046",
    "affectedRows": 1,
    "updatedFields": ["route_desc = ?", "price_5t_below = ?", "price_22t_above = ?"]
  },
  "timestamp": "2025-12-14T11:58:30.000Z"
}
```

## 错误处理

### 通用响应格式
```json
{
  "success": false,
  "message": "错误描述",
  "error": "详细错误信息",
  "timestamp": "2025-12-14T11:58:30.000Z"
}
```

### 常见错误码
- `400`: 请求参数错误
- `404`: 数据不存在
- `409`: 数据重复
- `500`: 服务器内部错误

### 特殊错误处理
- 文件上传错误：文件大小超限、格式不支持
- Excel解析错误：文件损坏、格式错误
- 数据库错误：连接失败、表不存在、字段验证失败

## 部署说明

1. 运行建表脚本：
```bash
mysql -u root -p database_wahaha0924 < freight_price_base.sql
```

2. 安装依赖：
```bash
npm install
```

3. 启动服务：
```bash
npm run server
```

4. 访问接口：
- 后端服务：http://localhost:3003
- 运价管理接口：http://localhost:3003/api/freight/*

## 注意事项

1. Excel文件大小限制为10MB
2. 支持.xlsx和.xls格式
3. 路线代码唯一，不能重复
4. 运价字段必须为数字，保留2位小数
5. 22吨以上运价为可选字段
6. 所有操作都有详细的日志记录
7. 数据库操作使用事务保证数据一致性