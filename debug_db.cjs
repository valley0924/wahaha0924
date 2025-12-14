const mysql = require('mysql2/promise');

const dbConfig = {
  host: 'localhost',
  port: 3306,
  user: 'root',
  password: 'wahaha092425',
  database: 'database_wahaha0924',
  charset: 'utf8mb4',
  connectTimeout: 10000,
  namedPlaceholders: true
};

async function debugDatabase() {
  let connection;
  try {
    console.log('🔌 连接数据库...');
    connection = await mysql.createConnection(dbConfig);
    console.log('✅ 数据库连接成功');

    // 测试简单查询
    console.log('📊 测试简单查询...');
    const [rows1] = await connection.execute('SELECT COUNT(*) as count FROM waybill');
    console.log(`✅ 简单查询成功，记录数: ${rows1[0].count}`);

    // 测试带receiptDateDisplay的查询
    console.log('📊 测试带格式化字段的查询...');
    const query = 'SELECT *, CASE WHEN receiptDate IS NOT NULL THEN DATE_FORMAT(receiptDate, "%Y年%m月%d日") ELSE NULL END as receiptDateDisplay FROM waybill LIMIT 1';
    const [rows2] = await connection.execute(query);
    console.log(`✅ 格式化查询成功，返回记录数: ${rows2.length}`);
    if (rows2.length > 0) {
      console.log('📋 第一条记录的receiptDateDisplay:', rows2[0].receiptDateDisplay);
    }

    // 测试带参数的查询
    console.log('📊 测试带参数的分页查询...');
    const query2 = 'SELECT * FROM waybill ORDER BY id DESC LIMIT ? OFFSET ?';
    const [rows3] = await connection.execute(query2, [10, 0]);
    console.log(`✅ 分页查询成功，返回记录数: ${rows3.length}`);

    // 测试搜索查询
    console.log('📊 测试搜索查询...');
    const searchPattern = '%TEST%';
    const query3 = 'SELECT * FROM waybill WHERE transportId LIKE ? OR companyName LIKE ? OR routeCode LIKE ? LIMIT 5';
    const [rows4] = await connection.execute(query3, [searchPattern, searchPattern, searchPattern]);
    console.log(`✅ 搜索查询成功，返回记录数: ${rows4.length}`);

    console.log('\n🎉 所有数据库测试通过！');

  } catch (error) {
    console.error('❌ 数据库测试失败:', error.message);
    console.error('错误详情:', error);
  } finally {
    if (connection) {
      await connection.end();
      console.log('🔌 数据库连接已关闭');
    }
  }
}

debugDatabase();