const mysql = require('mysql2/promise');

// 数据库配置 - 与后端服务保持一致
const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || 'wahaha092425',
  database: process.env.DB_NAME || 'database_wahaha0924',
  charset: 'utf8mb4',
  connectTimeout: 10000,
  namedPlaceholders: true,
  acquireTimeout: 10000,
  timeout: 10000
};

async function verifyDatabaseLayer() {
  let connection;
  try {
    console.log('🔌 [数据库层] 开始验证...\n');
    
    // 1. 测试数据库连接
    console.log('1️⃣ 测试数据库连接...');
    connection = await mysql.createConnection(dbConfig);
    console.log('✅ 数据库连接成功');
    
    // 2. 验证数据库存在
    console.log('\n2️⃣ 验证数据库...');
    const [dbResult] = await connection.execute('SELECT DATABASE() as current_db');
    console.log(`✅ 当前数据库: ${dbResult[0].current_db}`);
    
    // 3. 验证表结构
    console.log('\n3️⃣ 验证waybill表结构...');
    const [tableExists] = await connection.execute(`
      SELECT COUNT(*) as count 
      FROM information_schema.tables 
      WHERE table_schema = DATABASE() AND table_name = 'waybill'
    `);
    
    if (tableExists[0].count === 0) {
      throw new Error('waybill表不存在');
    }
    console.log('✅ waybill表存在');
    
    // 4. 检查字段数量
    const [columns] = await connection.execute(`
      SELECT COLUMN_NAME, DATA_TYPE, IS_NULLABLE 
      FROM information_schema.columns 
      WHERE table_schema = DATABASE() AND table_name = 'waybill'
      ORDER BY ORDINAL_POSITION
    `);
    
    console.log(`✅ 表包含 ${columns.length} 个字段`);
    console.log('📋 字段列表:');
    columns.slice(0, 10).forEach(col => {
      console.log(`   - ${col.COLUMN_NAME} (${col.DATA_TYPE})`);
    });
    if (columns.length > 10) {
      console.log(`   ... 还有 ${columns.length - 10} 个字段`);
    }
    
    // 5. 检查数据量
    console.log('\n4️⃣ 检查数据量...');
    const [countResult] = await connection.execute('SELECT COUNT(*) as total FROM waybill');
    console.log(`✅ 表中有 ${countResult[0].total} 条记录`);
    
    // 6. 测试基础查询
    console.log('\n5️⃣ 测试基础查询...');
    const [testQuery] = await connection.execute(`
      SELECT *, 
        CASE WHEN receiptDate IS NOT NULL THEN DATE_FORMAT(receiptDate, "%Y年%m月%d日") ELSE NULL END as receiptDateDisplay 
      FROM waybill 
      LIMIT 5
    `);
    
    console.log(`✅ 查询成功，返回 ${testQuery.length} 条测试记录`);
    
    if (testQuery.length > 0) {
      console.log('📄 示例记录关键字段:');
      const record = testQuery[0];
      console.log(`   ID: ${record.id}`);
      console.log(`   运输单号: ${record.transportId || 'N/A'}`);
      console.log(`   路线代码: ${record.routeCode || 'N/A'}`);
      console.log(`   状态: ${record.status || 'N/A'}`);
      console.log(`   重量: ${record.weight || 'N/A'}吨`);
    }
    
    console.log('\n🎉 [数据库层] 验证完成！一切正常。');
    return { success: true, recordCount: countResult[0].total };
    
  } catch (error) {
    console.error('❌ [数据库层] 验证失败:');
    console.error(`   错误类型: ${error.name}`);
    console.error(`   错误信息: ${error.message}`);
    console.error(`   错误代码: ${error.code || 'N/A'}`);
    return { success: false, error: error.message };
  } finally {
    if (connection) {
      await connection.end();
      console.log('🔌 数据库连接已关闭');
    }
  }
}

// 运行验证
console.log('🚀 开始数据库层验证...\n');
verifyDatabaseLayer().then(result => {
  console.log('\n📊 验证结果汇总:', result);
}).catch(error => {
  console.error('\n💥 验证过程中发生严重错误:', error);
});