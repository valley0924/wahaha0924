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

async function debugSQL() {
  let connection;
  try {
    console.log('🔍 调试SQL查询...\n');
    connection = await mysql.createConnection(dbConfig);
    
    // 测试1: 最简单的查询
    console.log('1️⃣ 测试最简单的查询...');
    const [test1] = await connection.execute('SELECT COUNT(*) as count FROM waybill');
    console.log('✅ 简单查询成功:', test1[0].count, '条记录');
    
    // 测试2: 带CASE的查询
    console.log('\n2️⃣ 测试带CASE的查询...');
    const [test2] = await connection.execute(`
      SELECT id, transportId, 
        CASE WHEN receiptDate IS NOT NULL THEN DATE_FORMAT(receiptDate, "%Y年%m月%d日") ELSE NULL END as receiptDateDisplay 
      FROM waybill LIMIT 5
    `);
    console.log('✅ CASE查询成功:', test2.length, '条记录');
    
    // 测试3: 带LIMIT和OFFSET的查询
    console.log('\n3️⃣ 测试带LIMIT和OFFSET的查询...');
    const [test3] = await connection.execute('SELECT * FROM waybill ORDER BY id DESC LIMIT 10 OFFSET 0');
    console.log('✅ LIMIT/OFFSET查询成功:', test3.length, '条记录');
    
    // 测试4: 完整的查询（模拟API查询）
    console.log('\n4️⃣ 测试完整的API查询...');
    const parsedLimit = 100;
    const offset = 0;
    
    const [test4] = await connection.execute(`
      SELECT *, 
        CASE 
          WHEN receiptDate IS NOT NULL THEN DATE_FORMAT(receiptDate, "%Y年%m月%d日") 
          ELSE NULL 
        END as receiptDateDisplay
      FROM waybill 
      ORDER BY id DESC
      LIMIT ? OFFSET ?
    `, [parsedLimit, offset]);
    
    console.log('✅ 完整查询成功:', test4.length, '条记录');
    
    // 测试5: 带搜索条件的查询
    console.log('\n5️⃣ 测试带搜索条件的查询...');
    const searchPattern = '%100%';
    const [test5] = await connection.execute(`
      SELECT *, 
        CASE 
          WHEN receiptDate IS NOT NULL THEN DATE_FORMAT(receiptDate, "%Y年%m月%d日") 
          ELSE NULL 
        END as receiptDateDisplay
      FROM waybill 
      WHERE transportId LIKE ? 
      ORDER BY id DESC
      LIMIT 5
    `, [searchPattern]);
    
    console.log('✅ 搜索查询成功:', test5.length, '条记录');
    
    console.log('\n🎉 所有SQL测试通过！');
    
  } catch (error) {
    console.error('❌ SQL测试失败:');
    console.error('错误:', error.message);
    console.error('SQL状态:', error.sqlState);
    console.error('错误代码:', error.code);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

debugSQL();