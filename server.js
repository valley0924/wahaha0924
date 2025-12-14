const express = require('express');
const cors = require('cors');
const mysql = require('mysql2/promise');

const app = express();
const PORT = process.env.PORT || 3003;

// 中间件配置
app.use(cors({
  origin: ['http://localhost:5173', 'http://127.0.0.1:5173'],
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// 数据库配置
const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || 'wahaha092425',
  database: process.env.DB_NAME || 'database_wahaha0924',
  charset: 'utf8mb4',
  connectTimeout: 10000,
  namedPlaceholders: true
};

// 统一错误处理中间件
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

// 响应格式化工具
const successResponse = (data, message = '操作成功') => ({
  success: true,
  message,
  data,
  timestamp: new Date().toISOString()
});

const errorResponse = (message, code = 500, details = null) => ({
  success: false,
  message,
  error: details,
  timestamp: new Date().toISOString()
});

// 健康检查接口
app.get('/api/health', (req, res) => {
  res.json(successResponse({
    status: 'healthy',
    uptime: process.uptime(),
    timestamp: new Date().toISOString()
  }, '后端服务运行正常'));
});

// 运单数据查询接口
app.get('/api/waybills', asyncHandler(async (req, res) => {
  const connection = await mysql.createConnection(dbConfig);
  
  try {
    // 参数验证和清理
    const { 
      limit = 100, 
      page = 1, 
      search = '',
      sortBy = 'id',
      sortOrder = 'DESC'
    } = req.query;
    
    // 数据类型转换和边界检查
    const parsedLimit = Math.min(Math.max(parseInt(limit) || 100, 1), 1000);
    const parsedPage = Math.max(parseInt(page) || 1, 1);
    const offset = (parsedPage - 1) * parsedLimit;
    
    // SQL注入防护 - 白名单验证
    const allowedSortFields = ['id', 'transportId', 'routeCode', 'status', 'importDate', 'weight', 'quantity'];
    const allowedSortOrders = ['ASC', 'DESC'];
    const safeSortBy = allowedSortFields.includes(sortBy) ? sortBy : 'id';
    const safeSortOrder = allowedSortOrders.includes(sortOrder.toUpperCase()) ? sortOrder.toUpperCase() : 'DESC';
    
    // 构建查询语句
    let whereClause = '';
    let queryParams = [];
    
    if (search && search.trim()) {
      const searchPattern = `%${search.trim()}%`;
      whereClause = ' WHERE transportId LIKE ? OR companyName LIKE ? OR routeCode LIKE ? OR status LIKE ?';
      queryParams.push(searchPattern, searchPattern, searchPattern, searchPattern);
    }
    
    // 主查询
    const mainQuery = `
      SELECT *, 
        CASE 
          WHEN receiptDate IS NOT NULL THEN DATE_FORMAT(receiptDate, "%Y年%m月%d日") 
          ELSE NULL 
        END as receiptDateDisplay
      FROM waybill 
      ${whereClause}
      ORDER BY ${safeSortBy} ${safeSortOrder}
      LIMIT ? OFFSET ?
    `;
    
    // 计数查询
    const countQuery = `SELECT COUNT(*) as total FROM waybill ${whereClause}`;
    
    // 执行查询
    const [rows] = await connection.execute(mainQuery, [...queryParams, parsedLimit, offset]);
    const [countResult] = await connection.execute(countQuery, queryParams);
    
    const total = countResult[0].total;
    const totalPages = Math.ceil(total / parsedLimit);
    
    // 响应数据
    const responseData = {
      records: rows || [],
      pagination: {
        currentPage: parsedPage,
        totalPages,
        totalRecords: total,
        recordsPerPage: parsedLimit,
        hasNextPage: parsedPage < totalPages,
        hasPrevPage: parsedPage > 1
      },
      filters: {
        search: search || '',
        sortBy: safeSortBy,
        sortOrder: safeSortOrder
      }
    };
    
    res.json(successResponse(responseData, `成功获取 ${rows.length} 条运单数据`));
    
  } catch (error) {
    console.error('运单查询错误:', error);
    res.status(500).json(errorResponse(
      '运单数据查询失败',
      500,
      {
        errorType: error.code || 'DATABASE_ERROR',
        message: error.message
      }
    ));
  } finally {
    await connection.end();
  }
}));

// 数据库健康检查接口
app.get('/api/health/db', asyncHandler(async (req, res) => {
  const connection = await mysql.createConnection(dbConfig);
  try {
    const [rows] = await connection.execute('SELECT 1 as test');
    const [countResult] = await connection.execute('SELECT COUNT(*) as total FROM waybill');
    
    res.json(successResponse({
      database: 'connected',
      totalRecords: countResult[0].total,
      testQuery: rows[0]
    }, '数据库连接正常'));
  } finally {
    await connection.end();
  }
}));

// 全局错误处理
app.use((error, req, res, next) => {
  console.error('未捕获的异常:', error);
  res.status(500).json(errorResponse('服务器内部错误', 500));
});

// 启动服务器
const server = app.listen(PORT, () => {
  console.log('✅===================================================');
  console.log('🚀 娃哈系统后端服务启动成功！');
  console.log(`   主机: http://localhost:${PORT}`);
  console.log(`   环境: ${process.env.NODE_ENV || 'development'}`);
  console.log(`   时间: ${new Date().toLocaleString('zh-CN')}`);
  console.log('---------------------------------------------------');
  console.log('📦 可用API接口:');
  console.log(`   🌡️  健康检查: http://localhost:${PORT}/api/health`);
  console.log(`   🔗 数据库检查: http://localhost:${PORT}/api/health/db`);
  console.log(`   📊 运单列表: http://localhost:${PORT}/api/waybills`);
  console.log('✅===================================================');
});

// 处理服务器启动错误
server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`❌ 错误: 端口 ${PORT} 已被占用`);
  } else {
    console.error('❌ 服务器启动失败:', err);
  }
  process.exit(1);
});

// 优雅关闭处理
const gracefulShutdown = (signal) => {
  console.log(`\n收到 ${signal} 信号，开始优雅关闭...`);
  server.close(() => {
    console.log('HTTP 服务器已关闭');
    process.exit(0);
  });
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));