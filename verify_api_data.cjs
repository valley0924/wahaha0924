const mysql = require('mysql2/promise');

const dbConfig = {
  host: 'localhost',
  port: 3306,
  user: 'root',
  password: 'wahaha092425',
  database: 'database_wahaha0924',
  charset: 'utf8mb4'
};

async function verifyApiData() {
  const connection = await mysql.createConnection(dbConfig);
  const [rows] = await connection.execute('SELECT * FROM waybill WHERE transportId = "API_TEST_TRANSPORT_001"');
  
  if (rows.length > 0) {
    const record = rows[0];
    console.log('✅ 找到API测试数据！');
    console.log('📊 记录包含字段数:', Object.keys(record).length);
    console.log('🔑 关键验证字段:');
    console.log('  transportId:', record.transportId);
    console.log('  status:', record.status);
    console.log('  receiptDate:', record.receiptDate);
    console.log('  receiptStatus:', record.receiptStatus);
    console.log('  summaryUnitPrice:', record.summaryUnitPrice);
    console.log('  singleProductValue:', record.singleProductValue);
    console.log('  cargoHasDamage:', record.cargoHasDamage);
    console.log('  cargoDamageAmount:', record.cargoDamageAmount);
    console.log('  receiptExpressFee:', record.receiptExpressFee);
    
    await connection.execute('DELETE FROM waybill WHERE transportId = "API_TEST_TRANSPORT_001"');
    console.log('🗑️ 测试数据已清理');
  } else {
    console.log('❌ 未找到API测试数据');
  }
  await connection.end();
}

verifyApiData();