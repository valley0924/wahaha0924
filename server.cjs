const express = require('express');
const cors = require('cors');
const mysql = require('mysql2/promise');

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
    
    // 如果有搜索条件，重新执行带参数的查询
    if (whereClause) {
      [rows] = await connection.execute(mainQuery, queryParams);
      [countResult] = await connection.execute(countQuery, queryParams);
    }
    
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

// 运单数据导入接口
app.post('/api/waybills/import', asyncHandler(async (req, res) => {
  const { waybills, duplicateAction = 'skip' } = req.body;

  if (!waybills || !Array.isArray(waybills)) {
    return res.status(400).json(errorResponse('无效的运单数据', 400));
  }

  console.log(`📥 开始导入 ${waybills.length} 条运单数据，重复策略: ${duplicateAction}`);

  const connection = await mysql.createConnection(dbConfig);

  try {
    let added = 0;
    let skipped = 0;
    let merged = 0;
    const errors = [];

    // 批量处理运单数据
    for (const waybill of waybills) {
      try {
        // 检查是否已存在
        const [existing] = await connection.execute(
          'SELECT id FROM waybill WHERE transportId = ?',
          [waybill.transportId]
        );

        if (existing.length > 0) {
          if (duplicateAction === 'skip') {
            skipped++;
            continue;
          } else if (duplicateAction === 'overwrite') {
            // 合并更新：保留原有的非空值，覆盖新数据
            const updateFields = [];
            const updateValues = [];

            // 定义所有可更新的字段
            const fields = [
              'status', 'deliveryOrderNo', 'deliveryItemNo', 'r3DeliveryNo', 'orderNo',
              'companyName', 'secondaryDispatch', 'dispatchTime', 'isAssigned', 'routeCode',
              'routeDescription', 'destination', 'productName', 'warehouseName', 'customerDescription',
              'customerPhone', 'customerAddress', 'market', 'plannedDeliveryTime', 'plannedWeight',
              'plannedQuantity', 'quantity', 'weight', 'costCreationDate', 'palletMark',
              'outboundType', 'assignedDriverCode', 'assignedDriverTime', 'driverCode',
              'driverName', 'driverPhone', 'truckNo', 'shippingPostDate', 'pickupConfirmDate',
              'theoreticalDistance', 'latestArrivalDate', 'arrivalDate', 'arrivalExceptionReason',
              'arrivalExceptionNote', 'actualArrivalDate', 'arrivalOffsetDays', 'detentionMark',
              'unloadingTime', 'receiptTime', 'dispatchId', 'receiptDate', 'receiptDateDisplay',
              'receiptStatus', 'receiptImageName', 'receiptImageUrl', 'cargoHasDamage',
              'cargoDamageDeductTarget', 'cargoDamageAmount', 'receiptExpressFee', 'unitPrice',
              'calculatedValue', 'groupKey', 'summaryUnitPrice', 'singleProductValue'
            ];

            fields.forEach(field => {
              if (waybill[field] !== undefined && waybill[field] !== null && waybill[field] !== '') {
                updateFields.push(`${field} = ?`);
                updateValues.push(waybill[field]);
              }
            });

            if (updateFields.length > 0) {
              const updateQuery = `UPDATE waybill SET ${updateFields.join(', ')} WHERE transportId = ?`;
              await connection.execute(updateQuery, [...updateValues, waybill.transportId]);
              merged++;
            } else {
              skipped++;
            }
          }
        } else {
          // 新增运单
          const insertQuery = `
            INSERT INTO waybill (
              status, deliveryOrderNo, deliveryItemNo, r3DeliveryNo, orderNo, transportId,
              companyName, secondaryDispatch, dispatchTime, isAssigned, routeCode, routeDescription,
              destination, productName, warehouseName, customerDescription, customerPhone, customerAddress,
              market, plannedDeliveryTime, plannedWeight, plannedQuantity, quantity, weight,
              costCreationDate, palletMark, outboundType, assignedDriverCode, assignedDriverTime,
              driverCode, driverName, driverPhone, truckNo, shippingPostDate, pickupConfirmDate,
              theoreticalDistance, latestArrivalDate, arrivalDate, arrivalExceptionReason,
              arrivalExceptionNote, actualArrivalDate, arrivalOffsetDays, detentionMark,
              unloadingTime, receiptTime, importDate, dispatchId, receiptDate, receiptDateDisplay,
              receiptStatus, receiptImageName, receiptImageUrl, cargoHasDamage,
              cargoDamageDeductTarget, cargoDamageAmount, receiptExpressFee, unitPrice,
              calculatedValue, groupKey, summaryUnitPrice, singleProductValue
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `;

          const values = [
            waybill.status || '待处理',
            waybill.deliveryOrderNo || '',
            waybill.deliveryItemNo || '',
            waybill.r3DeliveryNo || '',
            waybill.orderNo || '',
            waybill.transportId,
            waybill.companyName || '',
            waybill.secondaryDispatch || '',
            waybill.dispatchTime || null,
            waybill.isAssigned || '',
            waybill.routeCode || '',
            waybill.routeDescription || '',
            waybill.destination || '',
            waybill.productName || '',
            waybill.warehouseName || '',
            waybill.customerDescription || '',
            waybill.customerPhone || '',
            waybill.customerAddress || '',
            waybill.market || '',
            waybill.plannedDeliveryTime || null,
            waybill.plannedWeight || null,
            waybill.plannedQuantity || null,
            waybill.quantity || 0,
            waybill.weight || 0,
            waybill.costCreationDate || null,
            waybill.palletMark || '',
            waybill.outboundType || '',
            waybill.assignedDriverCode || '',
            waybill.assignedDriverTime || null,
            waybill.driverCode || '',
            waybill.driverName || '',
            waybill.driverPhone || '',
            waybill.truckNo || '',
            waybill.shippingPostDate || null,
            waybill.pickupConfirmDate || null,
            waybill.theoreticalDistance || '',
            waybill.latestArrivalDate || null,
            waybill.arrivalDate || null,
            waybill.arrivalExceptionReason || '',
            waybill.arrivalExceptionNote || '',
            waybill.actualArrivalDate || '',
            waybill.arrivalOffsetDays || '',
            waybill.detentionMark || '',
            waybill.unloadingTime || null,
            waybill.receiptTime || null,
            waybill.importDate || new Date().toISOString().split('T')[0],
            waybill.dispatchId || null,
            waybill.receiptDate || null,
            waybill.receiptDateDisplay || null,
            waybill.receiptStatus || null,
            waybill.receiptImageName || null,
            waybill.receiptImageUrl || '',
            waybill.cargoHasDamage || false,
            waybill.cargoDamageDeductTarget || null,
            waybill.cargoDamageAmount || null,
            waybill.receiptExpressFee || null,
            waybill.unitPrice || null,
            waybill.calculatedValue || null,
            waybill.groupKey || null,
            waybill.summaryUnitPrice || null,
            waybill.singleProductValue || null
          ];

          // 临时：逐步添加字段进行测试 - 从简单版本开始
          const simpleQuery = `
            INSERT INTO waybill (
              status, deliveryOrderNo, transportId, routeCode, quantity, weight, importDate
            ) VALUES (?, ?, ?, ?, ?, ?, ?)
          `;
          const simpleValues = [
            waybill.status || '待处理',
            waybill.deliveryOrderNo || '',
            waybill.transportId,
            waybill.routeCode || '',
            waybill.quantity || 0,
            waybill.weight || 0,
            waybill.importDate || new Date().toISOString().split('T')[0]
          ];
          await connection.execute(simpleQuery, simpleValues);
          added++;
        }
      } catch (error) {
        console.error(`❌ 处理运单 ${waybill.transportId} 时出错:`, error);
        errors.push({
          transportId: waybill.transportId,
          error: error.message
        });
      }
    }

    const statistics = {
      added,
      skipped,
      merged,
      errors: errors.length,
      total: waybills.length
    };

    console.log(`✅ 导入完成: 新增${added}条, 跳过${skipped}条, 合并${merged}条, 错误${errors.length}条`);

    res.json(successResponse({
      statistics,
      errors: errors.length > 0 ? errors : undefined
    }, `成功导入运单数据`));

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

// 运价基础资料查询接口
app.get('/api/freight/list', asyncHandler(async (req, res) => {
  const connection = await mysql.createConnection(dbConfig);

  try {
    // 参数验证和清理
    const {
      limit = 100,
      page = 1,
      search = '',
      sortBy = 'route_code',
      sortOrder = 'ASC'
    } = req.query;

    // 数据类型转换和边界检查
    const parsedLimit = Math.min(Math.max(parseInt(limit) || 100, 1), 1000);
    const parsedPage = Math.max(parseInt(page) || 1, 1);
    const offset = (parsedPage - 1) * parsedLimit;

    // SQL注入防护 - 白名单验证
    const allowedSortFields = ['id', 'route_code', 'route_desc', 'price_5t_below', 'price_9t_below', 'price_12t_below', 'price_22t_below', 'price_22t_above', 'create_time', 'update_time'];
    const allowedSortOrders = ['ASC', 'DESC'];
    const safeSortBy = allowedSortFields.includes(sortBy) ? sortBy : 'route_code';
    const safeSortOrder = allowedSortOrders.includes(sortOrder.toUpperCase()) ? sortOrder.toUpperCase() : 'ASC';

    // 构建查询语句
    let whereClause = '';
    let queryParams = [];

    if (search && search.trim()) {
      const searchPattern = `%${search.trim()}%`;
      whereClause = ' WHERE route_code LIKE ? OR route_desc LIKE ?';
      queryParams.push(searchPattern, searchPattern);
    }

    // 主查询
    const mainQuery = `
      SELECT id, route_code, route_desc, price_5t_below, price_9t_below, price_12t_below, price_22t_below, price_22t_above,
             DATE_FORMAT(create_time, "%Y-%m-%d %H:%i:%s") as create_time,
             DATE_FORMAT(update_time, "%Y-%m-%d %H:%i:%s") as update_time
      FROM freight_price_base
      ${whereClause}
      ORDER BY ${safeSortBy} ${safeSortOrder}
      LIMIT ${parsedLimit} OFFSET ${offset}
    `;

    // 计数查询
    const countQuery = `SELECT COUNT(*) as total FROM freight_price_base ${whereClause}`;

    // 执行查询
    let [rows] = await connection.execute(mainQuery);
    let [countResult] = await connection.execute(countQuery);

    // 如果有搜索条件，重新执行带参数的查询
    if (whereClause) {
      [rows] = await connection.execute(mainQuery, queryParams);
      [countResult] = await connection.execute(countQuery, queryParams);
    }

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

    res.json(successResponse(responseData, `成功获取 ${rows.length} 条运价数据`));

  } catch (error) {
    console.error('运价查询错误:', error);
    res.status(500).json(errorResponse(
      '运价数据查询失败',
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

// 产值计算接口
app.post('/api/calculate/output', asyncHandler(async (req, res) => {
  console.log('🔢 开始执行产值计算...');

  const connection = await mysql.createConnection(dbConfig);

  try {
    // 第1步：获取所有运单数据
    const [waybills] = await connection.execute(`
      SELECT
        id, transportId, routeCode, r3DeliveryNo, assignedDriverTime,
        weight, groupKey, summaryUnitPrice, singleProductValue
      FROM waybill
      WHERE weight > 0 AND routeCode IS NOT NULL
      ORDER BY assignedDriverTime, routeCode, r3DeliveryNo
    `);

    if (waybills.length === 0) {
      return res.json(successResponse({
        processedCount: 0,
        groupsCount: 0,
        totalValue: 0,
        message: '没有找到有效的运单数据'
      }, '产值计算完成'));
    }

    console.log(`📊 找到 ${waybills.length} 条运单数据`);

    // 第2步：按分组键分组并计算
    const groups = new Map();
    let processedCount = 0;
    let totalValue = 0;

    // 分组处理
    waybills.forEach(waybill => {
      // 生成分组键：指派司机日期 + 线路 + R3单号
      const assignedDate = waybill.assignedDriverTime
        ? new Date(waybill.assignedDriverTime).toISOString().split('T')[0]
        : 'UNKNOWN';
      const routeCode = waybill.routeCode || 'UNKNOWN';
      const r3No = waybill.r3DeliveryNo || 'UNKNOWN';
      const groupKey = `${assignedDate}_${routeCode}_${r3No}`;

      if (!groups.has(groupKey)) {
        groups.set(groupKey, {
          groupKey,
          waybills: [],
          totalWeight: 0,
          summaryUnitPrice: null,
          routeCode
        });
      }

      const group = groups.get(groupKey);
      group.waybills.push(waybill);
      group.totalWeight += parseFloat(waybill.weight) || 0;
    });

    console.log(`📦 分组完成，共 ${groups.size} 个分组`);

    // 第3步：为每个分组计算取价和产值
    for (const [groupKey, group] of groups) {
      // 根据线路代码查找运价
      const [freightPrices] = await connection.execute(`
        SELECT price_5t_below, price_9t_below, price_12t_below, price_22t_below, price_22t_above
        FROM freight_price_base
        WHERE route_code = ?
      `, [group.routeCode]);

      if (freightPrices.length > 0) {
        const priceData = freightPrices[0];
        const totalWeight = group.totalWeight;

        // 根据总重量匹配价格档位
        let matchedPrice = null;
        if (totalWeight <= 5) {
          matchedPrice = priceData.price_5t_below;
        } else if (totalWeight <= 9) {
          matchedPrice = priceData.price_9t_below;
        } else if (totalWeight <= 12) {
          matchedPrice = priceData.price_12t_below;
        } else if (totalWeight <= 22) {
          matchedPrice = priceData.price_22t_below;
        } else {
          matchedPrice = priceData.price_22t_above;
        }

        group.summaryUnitPrice = matchedPrice;

        // 计算每条运单的产值并更新数据库
        for (const waybill of group.waybills) {
          const singleValue = matchedPrice * parseFloat(waybill.weight);

          await connection.execute(`
            UPDATE waybill
            SET
              groupKey = ?,
              summaryUnitPrice = ?,
              singleProductValue = ?
            WHERE id = ?
          `, [groupKey, matchedPrice, singleValue, waybill.id]);

          totalValue += singleValue;
          processedCount++;
        }
      } else {
        console.log(`⚠️ 线路 ${group.routeCode} 未找到运价数据`);
        // 无运价的分组，设置产值为0
        for (const waybill of group.waybills) {
          await connection.execute(`
            UPDATE waybill
            SET
              groupKey = ?,
              summaryUnitPrice = NULL,
              singleProductValue = 0
            WHERE id = ?
          `, [groupKey, waybill.id]);
        }
      }
    }

    console.log(`✅ 产值计算完成，处理了 ${processedCount} 条运单，总产值: ¥${totalValue.toFixed(2)}`);

    // 第4步：返回计算结果统计
    const responseData = {
      processedCount,
      groupsCount: groups.size,
      totalValue: parseFloat(totalValue.toFixed(2)),
      groups: Array.from(groups.values()).map(g => ({
        groupKey: g.groupKey,
        count: g.waybills.length,
        totalWeight: parseFloat(g.totalWeight.toFixed(2)),
        summaryUnitPrice: g.summaryUnitPrice,
        routeCode: g.routeCode
      }))
    };

    res.json(successResponse(responseData, `产值计算完成，处理了 ${processedCount} 条运单`));

  } catch (error) {
    console.error('❌ 产值计算错误:', error);
    res.status(500).json(errorResponse(
      '产值计算失败',
      500,
      {
        errorType: error.code || 'CALCULATION_ERROR',
        message: error.message
      }
    ));
  } finally {
    await connection.end();
  }
}));

// 更新回单信息接口
app.put('/api/waybills/:id/receipt', asyncHandler(async (req, res) => {
  const { id } = req.params;
  const receiptData = req.body;

  console.log('🔧 收到回单更新请求:', { id, receiptData });

  const connection = await mysql.createConnection(dbConfig);
  try {
    // 检查运单是否存在 (id可能是数字或transportId字符串)
    const [existing] = await connection.execute(
      'SELECT id, transportId FROM waybill WHERE id = ? OR transportId = ?',
      [id, id]
    );

    if (existing.length === 0) {
      return res.status(404).json(errorResponse('运单不存在', 404));
    }

    // 更新回单信息
    const updateFields = [];
    const updateValues = [];

    if (receiptData.receiptStatus !== undefined) {
      updateFields.push('receiptStatus = ?');
      updateValues.push(receiptData.receiptStatus);
    }

    if (receiptData.receiptDate !== undefined) {
      updateFields.push('receiptDate = ?');
      updateValues.push(receiptData.receiptDate);
    }

    if (receiptData.receiptImageUrl !== undefined) {
      updateFields.push('receiptImageUrl = ?');
      updateValues.push(receiptData.receiptImageUrl);
    }

    if (receiptData.receiptImageName !== undefined) {
      updateFields.push('receiptImageName = ?');
      updateValues.push(receiptData.receiptImageName);
    }

    if (receiptData.cargoHasDamage !== undefined) {
      updateFields.push('cargoHasDamage = ?');
      updateValues.push(receiptData.cargoHasDamage ? 1 : 0);
    }

    if (receiptData.cargoDamageDeductTarget !== undefined) {
      updateFields.push('cargoDamageDeductTarget = ?');
      updateValues.push(receiptData.cargoDamageDeductTarget);
    }

    if (receiptData.cargoDamageAmount !== undefined) {
      updateFields.push('cargoDamageAmount = ?');
      updateValues.push(receiptData.cargoDamageAmount);
    }

    if (receiptData.receiptExpressFee !== undefined) {
      updateFields.push('receiptExpressFee = ?');
      updateValues.push(receiptData.receiptExpressFee);
    }

    if (updateFields.length === 0) {
      return res.status(400).json(errorResponse('没有提供有效的更新数据', 400));
    }

    const updateQuery = `UPDATE waybill SET ${updateFields.join(', ')} WHERE id = ? OR transportId = ?`;
    const allUpdateValues = [...updateValues, id, id]; // WHERE 条件

    console.log('📝 更新SQL:', updateQuery);
    console.log('📝 更新参数:', allUpdateValues);

    let result;
    try {
      result = await connection.execute(updateQuery, allUpdateValues);
    } catch (sqlError) {
      console.error('❌ SQL执行错误:', sqlError);
      throw sqlError;
    }

    if (result.affectedRows > 0) {
      // 查询更新后的数据
      const [updated] = await connection.execute(
        'SELECT * FROM waybill WHERE id = ? OR transportId = ?',
        [id, id]
      );

      res.json(successResponse({
        updatedId: id,
        updatedFields: updateFields,
        affectedRows: result.affectedRows,
        data: updated[0]
      }, '回单信息更新成功'));
    } else {
      res.status(400).json(errorResponse('更新失败，未找到匹配记录', 400));
    }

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