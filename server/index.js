const express = require('express');
const cors = require('cors');
const mysql = require('mysql2/promise');
const multer = require('multer');
const xlsx = require('xlsx');

const app = express();
const PORT = process.env.PORT || 3005;

// 中间件配置
app.use(cors({
  origin: ['http://localhost:5173', 'http://127.0.0.1:5173', 'http://localhost:3000', 'http://127.0.0.1:3000'],
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// 文件上传配置
const storage = multer.memoryStorage();
const upload = multer({
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (req, file, cb) => {
    // 检查文件扩展名
    const allowedExtensions = ['.xlsx', '.xls'];
    const fileExtension = file.originalname.toLowerCase().substring(file.originalname.lastIndexOf('.'));

    if (allowedExtensions.includes(fileExtension)) {
      cb(null, true);
    } else {
      cb(new Error('只允许上传 Excel 文件 (.xlsx 或 .xls)'));
    }
  }
});

// 数据库配置
const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || 'wahaha092425',
  database: process.env.DB_NAME || 'database_wahaha0924',
  charset: 'utf8mb4',
  connectTimeout: 10000,
  acquireTimeout: 60000,
  timeout: 60000,
  namedPlaceholders: true
};

// 数据库连接池配置（生产级）
const pool = mysql.createPool({
  ...dbConfig,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  idleTimeout: 60000,
  maxIdle: 5,
  enableKeepAlive: true,
  keepAliveInitialDelay: 0
});

// 连接池事件监听
pool.on('connection', (connection) => {
  console.log(`📡 数据库连接已建立 - ID: ${connection.threadId}`);
});

pool.on('error', (err) => {
  console.error('❌ 数据库连接池错误:', err);
  if (err.code === 'PROTOCOL_CONNECTION_LOST') {
    console.log('🔄 数据库连接丢失，尝试重连...');
  }
  if (err.code === 'ER_CON_COUNT_ERROR') {
    console.log('⚠️ 数据库连接数过多');
  }
  if (err.code === 'ECONNREFUSED') {
    console.log('❌ 数据库连接被拒绝');
  }
});

// 测试数据库连接
async function testDatabaseConnection() {
  try {
    const connection = await pool.getConnection();
    console.log('✅ 数据库连接池初始化成功');
    connection.release();
  } catch (error) {
    console.error('❌ 数据库连接池初始化失败:', error.message);
    process.exit(1);
  }
}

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
  const connection = await pool.getConnection();
  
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
    const mainQuery = 'SELECT *, receiptDate FROM waybill' + whereClause + ' ORDER BY ' + safeSortBy + ' ' + safeSortOrder + ' LIMIT ' + parsedLimit + ' OFFSET ' + offset;

    // 计数查询
    const countQuery = `SELECT COUNT(*) as total FROM waybill ${whereClause}`;

    // 执行查询
    let [rows] = await connection.execute(mainQuery);
    let [countResult] = await connection.execute(countQuery, whereClause ? queryParams : []);
    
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
    connection.release();
  }
}));

// 删除运单接口
app.delete('/api/waybills/:id', asyncHandler(async (req, res) => {
  const connection = await pool.getConnection();

  try {
    const { id } = req.params;

    if (!id || isNaN(parseInt(id))) {
      return res.status(400).json(errorResponse('无效的运单ID', 400));
    }

    await connection.beginTransaction();

    // 先检查记录是否存在
    const [exists] = await connection.execute('SELECT id, transportId FROM waybill WHERE id = ?', [id]);

    if (exists.length === 0) {
      await connection.rollback();
      return res.status(404).json(errorResponse('运单不存在', 404));
    }

    // 执行删除
    const [result] = await connection.execute('DELETE FROM waybill WHERE id = ?', [id]);

    await connection.commit();

    res.json(successResponse({
      deletedId: parseInt(id),
      transportId: exists[0].transportId,
      affectedRows: result.affectedRows
    }, '运单删除成功'));

  } catch (error) {
    await connection.rollback();
    console.error('运单删除错误:', error);
    res.status(500).json(errorResponse('运单删除失败', 500, error.message));
  } finally {
    connection.release();
  }
}));

// 更新回单信息接口
app.put('/api/waybills/:id/receipt', asyncHandler(async (req, res) => {
  const connection = await pool.getConnection();

  try {
    const { id } = req.params;
    const {
      receiptDate,
      receiptStatus,
      receiptImageName,
      receiptImageUrl,
      cargoHasDamage,
      cargoDamageDeductTarget,
      cargoDamageAmount,
      receiptExpressFee
    } = req.body;

    if (!id || isNaN(parseInt(id))) {
      return res.status(400).json(errorResponse('无效的运单ID', 400));
    }

    // 验证必填字段
    if (!receiptDate || !receiptStatus) {
      return res.status(400).json(errorResponse('回单日期和状态为必填字段', 400));
    }

    await connection.beginTransaction();

    // 检查记录是否存在
    const [exists] = await connection.execute('SELECT id, transportId FROM waybill WHERE id = ?', [id]);

    if (exists.length === 0) {
      await connection.rollback();
      return res.status(404).json(errorResponse('运单不存在', 404));
    }

    // 构建更新字段
    const updateFields = [];
    const updateValues = [];

    // 基础回单信息
    updateFields.push('receiptDate = ?');
    updateValues.push(receiptDate);

    updateFields.push('receiptStatus = ?');
    updateValues.push(receiptStatus);

    if (receiptImageName !== undefined) {
      updateFields.push('receiptImageName = ?');
      updateValues.push(receiptImageName);
    }

    if (receiptImageUrl !== undefined) {
      updateFields.push('receiptImageUrl = ?');
      updateValues.push(receiptImageUrl);
    }

    // 货损处理信息
    if (cargoHasDamage !== undefined) {
      updateFields.push('cargoHasDamage = ?');
      updateValues.push(cargoHasDamage);
    }

    if (cargoDamageDeductTarget !== undefined) {
      updateFields.push('cargoDamageDeductTarget = ?');
      updateValues.push(cargoDamageDeductTarget);
    }

    if (cargoDamageAmount !== undefined) {
      updateFields.push('cargoDamageAmount = ?');
      updateValues.push(cargoDamageAmount);
    }

    // 快递费信息
    if (receiptExpressFee !== undefined) {
      updateFields.push('receiptExpressFee = ?');
      updateValues.push(receiptExpressFee);
    }

    if (updateFields.length === 0) {
      await connection.rollback();
      return res.status(400).json(errorResponse('没有提供需要更新的字段', 400));
    }

    updateValues.push(id);

    const updateQuery = `
      UPDATE waybill
      SET ${updateFields.join(', ')}
      WHERE id = ?
    `;

    const [result] = await connection.execute(updateQuery, updateValues);

    await connection.commit();

    res.json(successResponse({
      updatedId: parseInt(id),
      transportId: exists[0].transportId,
      affectedRows: result.affectedRows,
      updatedFields: updateFields
    }, '回单信息更新成功'));

  } catch (error) {
    await connection.rollback();
    console.error('回单信息更新错误:', error);
    res.status(500).json(errorResponse('回单信息更新失败', 500, error.message));
  } finally {
    connection.release();
  }
}));

// 数据库健康检查接口
app.get('/api/health/db', asyncHandler(async (req, res) => {
  const connection = await pool.getConnection();
  try {
    const [rows] = await connection.execute('SELECT 1 as test');
    const [countResult] = await connection.execute('SELECT COUNT(*) as total FROM waybill');

    res.json(successResponse({
      database: 'connected',
      totalRecords: countResult[0].total,
      testQuery: rows[0]
    }, '数据库连接正常'));
  } finally {
    connection.release();
  }
}));

// 运价数据导入接口
app.post('/api/freight/import', upload.single('file'), asyncHandler(async (req, res) => {
  const connection = await pool.getConnection();

  try {
    if (!req.file) {
      return res.status(400).json(errorResponse('请上传 Excel 文件', 400));
    }

    // 解析 Excel 文件
    const workbook = xlsx.read(req.file.buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const jsonData = xlsx.utils.sheet_to_json(worksheet);

    if (jsonData.length === 0) {
      return res.status(400).json(errorResponse('Excel 文件为空或格式错误', 400));
    }

    console.log(`📊 开始导入运价数据，共 ${jsonData.length} 条记录`);

    await connection.beginTransaction();

    let inserted = 0;
    let updated = 0;
    let errors = 0;
    const errorDetails = [];

    for (let i = 0; i < jsonData.length; i++) {
      try {
        const row = jsonData[i];

        // 字段映射和验证
        const routeCode = row['路线代码'] || row['route_code'];
        const routeDesc = row['线路描述'] || row['route_desc'] || null;
        const price5t = parseFloat(row['5吨以下'] || row['price_5t_below']);
        const price9t = parseFloat(row['9吨以下'] || row['price_9t_below']);
        const price12t = parseFloat(row['12吨以下'] || row['price_12t_below']);
        const price22t = parseFloat(row['22吨以下'] || row['price_22t_below']);
        const price22tAbove = row['22吨以上'] || row['price_22t_above'];
        const price22tAboveParsed = price22tAbove ? parseFloat(price22tAbove) : null;

        // 必填字段验证
        if (!routeCode || routeCode.toString().trim() === '') {
          errors++;
          errorDetails.push(`第${i + 1}行：路线代码不能为空`);
          continue;
        }

        if (isNaN(price5t) || isNaN(price9t) || isNaN(price12t) || isNaN(price22t)) {
          errors++;
          errorDetails.push(`第${i + 1}行：运价格式错误，需为数字且保留 2 位小数`);
          continue;
        }

        if (price22tAbove && isNaN(price22tAboveParsed)) {
          errors++;
          errorDetails.push(`第${i + 1}行：22吨以上运价格式错误`);
          continue;
        }

        // 检查是否已存在
        const [existing] = await connection.execute(
          'SELECT id FROM freight_price_base WHERE route_code = ?',
          [routeCode.toString().trim()]
        );

        if (existing.length > 0) {
          // 更新现有记录
          await connection.execute(`
            UPDATE freight_price_base SET
              route_desc = ?,
              price_5t_below = ?,
              price_9t_below = ?,
              price_12t_below = ?,
              price_22t_below = ?,
              price_22t_above = ?,
              update_time = NOW()
            WHERE route_code = ?
          `, [
            routeDesc,
            price5t,
            price9t,
            price12t,
            price22t,
            price22tAboveParsed,
            routeCode.toString().trim()
          ]);
          updated++;
        } else {
          // 插入新记录
          await connection.execute(`
            INSERT INTO freight_price_base (
              route_code, route_desc, price_5t_below, price_9t_below,
              price_12t_below, price_22t_below, price_22t_above
            ) VALUES (?, ?, ?, ?, ?, ?, ?)
          `, [
            routeCode.toString().trim(),
            routeDesc,
            price5t,
            price9t,
            price12t,
            price22t,
            price22tAboveParsed
          ]);
          inserted++;
        }

      } catch (error) {
        errors++;
        errorDetails.push(`第${i + 1}行：${error.message}`);
        console.error(`处理运价数据时出错 [索引 ${i}]:`, error);
      }
    }

    await connection.commit();

    const responseData = {
      statistics: {
        total: jsonData.length,
        inserted,
        updated,
        errors,
        successRate: ((inserted + updated) / jsonData.length * 100).toFixed(2) + '%'
      },
      errors: errorDetails.slice(0, 10) // 只返回前10个错误
    };

    console.log(`✅ 运价数据导入完成: 新增 ${inserted} 条, 更新 ${updated} 条, 错误 ${errors} 条`);

    res.json(successResponse(responseData, `导入完成: 新增 ${inserted} 条, 更新 ${updated} 条, 错误 ${errors} 条`));

  } catch (error) {
    await connection.rollback();
    console.error('运价数据导入错误:', error);
    res.status(500).json(errorResponse('导入失败', 500, error.message));
  } finally {
    connection.release();
  }
}));

// 运价数据列表查询接口
app.get('/api/freight/list', asyncHandler(async (req, res) => {
  const connection = await pool.getConnection();

  try {
    // 参数验证和清理
    const {
      page = 1,
      limit = 20,
      search = '',
      minPrice,
      maxPrice,
      priceType = 'price_5t_below' // 默认按5吨以下运价筛选
    } = req.query;

    const parsedLimit = Math.min(Math.max(parseInt(limit) || 20, 1), 100);
    const parsedPage = Math.max(parseInt(page) || 1, 1);
    const offset = (parsedPage - 1) * parsedLimit;

    // 构建查询条件
    let whereConditions = [];
    let queryParams = [];

    if (search && search.trim()) {
      whereConditions.push('route_code LIKE ? OR route_desc LIKE ?');
      queryParams.push(`%${search.trim()}%`, `%${search.trim()}%`);
    }

    if (minPrice !== undefined && !isNaN(parseFloat(minPrice))) {
      whereConditions.push(`${priceType} >= ?`);
      queryParams.push(parseFloat(minPrice));
    }

    if (maxPrice !== undefined && !isNaN(parseFloat(maxPrice))) {
      whereConditions.push(`${priceType} <= ?`);
      queryParams.push(parseFloat(maxPrice));
    }

    const whereClause = whereConditions.length > 0 ? 'WHERE ' + whereConditions.join(' AND ') : '';

    // 主查询
    const mainQuery = `
      SELECT id, route_code, route_desc, price_5t_below, price_9t_below,
             price_12t_below, price_22t_below, price_22t_above,
             create_time, update_time
      FROM freight_price_base
      ${whereClause}
      ORDER BY update_time DESC
      LIMIT ${parsedLimit} OFFSET ${offset}
    `;

    // 计数查询
    const countQuery = `SELECT COUNT(*) as total FROM freight_price_base ${whereClause}`;

    // 执行查询
    const [rows] = await connection.execute(mainQuery, queryParams);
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
        minPrice: minPrice || null,
        maxPrice: maxPrice || null,
        priceType
      }
    };

    res.json(successResponse(responseData, `成功获取 ${rows.length} 条运价数据`));

  } catch (error) {
    console.error('运价数据查询错误:', error);
    res.status(500).json(errorResponse('运价数据查询失败', 500, error.message));
  } finally {
    connection.release();
  }
}));

// 运价数据详情查询接口
app.get('/api/freight/:route_code', asyncHandler(async (req, res) => {
  const connection = await pool.getConnection();

  try {
    const { route_code } = req.params;

    if (!route_code || route_code.trim() === '') {
      return res.status(400).json(errorResponse('路线代码不能为空', 400));
    }

    const [rows] = await connection.execute(
      `SELECT id, route_code, route_desc, price_5t_below, price_9t_below,
              price_12t_below, price_22t_below, price_22t_above,
              create_time, update_time
       FROM freight_price_base
       WHERE route_code = ?`,
      [route_code.trim()]
    );

    if (rows.length === 0) {
      return res.status(404).json(errorResponse('运价数据不存在', 404));
    }

    res.json(successResponse(rows[0], '运价数据获取成功'));

  } catch (error) {
    console.error('运价数据详情查询错误:', error);
    res.status(500).json(errorResponse('运价数据查询失败', 500, error.message));
  } finally {
    connection.release();
  }
}));

// 删除运价数据接口
app.delete('/api/freight/:route_code', asyncHandler(async (req, res) => {
  const connection = await pool.getConnection();

  try {
    const { route_code } = req.params;

    if (!route_code || route_code.trim() === '') {
      return res.status(400).json(errorResponse('路线代码不能为空', 400));
    }

    await connection.beginTransaction();

    // 先检查记录是否存在
    const [existing] = await connection.execute(
      'SELECT id, route_code, route_desc FROM freight_price_base WHERE route_code = ?',
      [route_code.trim()]
    );

    if (existing.length === 0) {
      await connection.rollback();
      return res.status(404).json(errorResponse('运价数据不存在', 404));
    }

    // 执行删除
    const [result] = await connection.execute(
      'DELETE FROM freight_price_base WHERE route_code = ?',
      [route_code.trim()]
    );

    await connection.commit();

    res.json(successResponse({
      deletedRouteCode: route_code.trim(),
      routeDesc: existing[0].route_desc,
      affectedRows: result.affectedRows
    }, '运价数据删除成功'));

  } catch (error) {
    await connection.rollback();
    console.error('运价数据删除错误:', error);
    res.status(500).json(errorResponse('运价数据删除失败', 500, error.message));
  } finally {
    connection.release();
  }
}));

// 更新运价数据接口
app.put('/api/freight/:route_code', asyncHandler(async (req, res) => {
  const connection = await pool.getConnection();

  try {
    const { route_code } = req.params;
    const {
      route_desc,
      price_5t_below,
      price_9t_below,
      price_12t_below,
      price_22t_below,
      price_22t_above
    } = req.body;

    if (!route_code || route_code.trim() === '') {
      return res.status(400).json(errorResponse('路线代码不能为空', 400));
    }

    // 验证运价字段
    const prices = { price_5t_below, price_9t_below, price_12t_below, price_22t_below };
    for (const [key, value] of Object.entries(prices)) {
      if (value !== undefined && (isNaN(parseFloat(value)) || parseFloat(value) < 0)) {
        return res.status(400).json(errorResponse(`${key} 格式错误，需为非负数字且保留 2 位小数`, 400));
      }
    }

    if (price_22t_above !== undefined && price_22t_above !== null &&
        (isNaN(parseFloat(price_22t_above)) || parseFloat(price_22t_above) < 0)) {
      return res.status(400).json(errorResponse('price_22t_above 格式错误，需为非负数字', 400));
    }

    await connection.beginTransaction();

    // 检查记录是否存在
    const [existing] = await connection.execute(
      'SELECT id FROM freight_price_base WHERE route_code = ?',
      [route_code.trim()]
    );

    if (existing.length === 0) {
      await connection.rollback();
      return res.status(404).json(errorResponse('运价数据不存在', 404));
    }

    // 构建更新语句
    const updateFields = [];
    const updateValues = [];

    if (route_desc !== undefined) {
      updateFields.push('route_desc = ?');
      updateValues.push(route_desc);
    }

    if (price_5t_below !== undefined) {
      updateFields.push('price_5t_below = ?');
      updateValues.push(parseFloat(price_5t_below));
    }

    if (price_9t_below !== undefined) {
      updateFields.push('price_9t_below = ?');
      updateValues.push(parseFloat(price_9t_below));
    }

    if (price_12t_below !== undefined) {
      updateFields.push('price_12t_below = ?');
      updateValues.push(parseFloat(price_12t_below));
    }

    if (price_22t_below !== undefined) {
      updateFields.push('price_22t_below = ?');
      updateValues.push(parseFloat(price_22t_below));
    }

    if (price_22t_above !== undefined) {
      updateFields.push('price_22t_above = ?');
      updateValues.push(price_22t_above === null ? null : parseFloat(price_22t_above));
    }

    if (updateFields.length === 0) {
      await connection.rollback();
      return res.status(400).json(errorResponse('没有提供需要更新的字段', 400));
    }

    updateFields.push('update_time = NOW()');
    updateValues.push(route_code.trim());

    const updateQuery = `
      UPDATE freight_price_base
      SET ${updateFields.join(', ')}
      WHERE route_code = ?
    `;

    const [result] = await connection.execute(updateQuery, updateValues);

    await connection.commit();

    res.json(successResponse({
      updatedRouteCode: route_code.trim(),
      affectedRows: result.affectedRows,
      updatedFields: updateFields.filter(f => !f.includes('update_time'))
    }, '运价数据更新成功'));

  } catch (error) {
    await connection.rollback();
    console.error('运价数据更新错误:', error);
    res.status(500).json(errorResponse('运价数据更新失败', 500, error.message));
  } finally {
    connection.release();
  }
}));

// 文件上传错误处理
app.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json(errorResponse('文件大小超过限制 (10MB)', 400));
    }
    return res.status(400).json(errorResponse('文件上传错误: ' + error.message, 400));
  }

  if (error.message && error.message.includes('只允许上传 Excel 文件')) {
    return res.status(400).json(errorResponse(error.message, 400));
  }

  next(error);
});

// 全局错误处理
app.use((error, req, res, next) => {
  console.error('未捕获的异常:', {
    message: error.message,
    stack: error.stack,
    url: req.url,
    method: req.method,
    ip: req.ip,
    timestamp: new Date().toISOString()
  });

  if (error.type === 'entity.parse.failed') {
    return res.status(400).json(errorResponse('请求数据格式错误', 400));
  }

  if (error.code === 'ER_DUP_ENTRY') {
    return res.status(409).json(errorResponse('数据已存在', 409));
  }

  if (error.code === 'ER_NO_SUCH_TABLE') {
    return res.status(500).json(errorResponse('数据库表不存在，请先运行建表脚本', 500));
  }

  res.status(500).json(errorResponse('服务器内部错误', 500));
});

// 启动服务器
const server = app.listen(PORT, async () => {
  console.log('✅===================================================');
  console.log('🚀 娃哈系统后端服务启动成功！');
  console.log(`   主机: http://localhost:${PORT}`);
  console.log(`   环境: ${process.env.NODE_ENV || 'development'}`);
  console.log(`   时间: ${new Date().toLocaleString('zh-CN')}`);

  // 测试数据库连接
  await testDatabaseConnection();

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