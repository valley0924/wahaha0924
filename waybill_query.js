// 运单数据查询脚本
import mysql from 'mysql2/promise';
import { DB_CONFIG } from './db.js';

/**
 * 查询数据库中的运单数据
 */
async function queryWaybillData() {
  let connection;
  try {
    // 1. 连接数据库
    connection = await mysql.createConnection(DB_CONFIG);
    console.log('✅ 成功连接到数据库');
    
    // 2. 查询运单总数
    const [countResult] = await connection.execute('SELECT COUNT(*) as total FROM waybill');
    const totalRecords = countResult[0].total;
    console.log(`📊 运单总数：${totalRecords} 条`);
    
    // 3. 查询最新的运单数据
    console.log('\n📋 最新的运单数据：');
    console.log('-' .repeat(120));
    console.log(`${'ID'.padEnd(5)} ${'运单号'.padEnd(15)} ${'运输ID'.padEnd(15)} ${'状态'.padEnd(10)} ${'目的地'.padEnd(20)} ${'客户'.padEnd(20)} ${'产品'.padEnd(20)}`);
    console.log('-' .repeat(120));
    
    const [waybillRows] = await connection.execute(
      'SELECT id, deliveryOrderNo, transportId, status, destination, customerDescription, productName FROM waybill ORDER BY id DESC LIMIT 10'
    );
    
    waybillRows.forEach(row => {
      // 安全处理可能为null的字段
      const id = row.id || '';
      const deliveryOrderNo = row.deliveryOrderNo || '';
      const transportId = row.transportId || '';
      const status = row.status || '';
      const destination = row.destination || '';
      const customerDescription = row.customerDescription || '';
      const productName = row.productName || '';
      
      console.log(`${id.toString().padEnd(5)} ${deliveryOrderNo.padEnd(15)} ${transportId.padEnd(15)} ${status.padEnd(10)} ${destination.padEnd(20)} ${customerDescription.padEnd(20)} ${productName.padEnd(20)}`);
    });
    
    console.log('-' .repeat(120));
    
    // 4. 按状态统计运单
    console.log('\n📊 运单状态统计：');
    const [statusStats] = await connection.execute(
      'SELECT status, COUNT(*) as count FROM waybill GROUP BY status'
    );
    
    statusStats.forEach(stat => {
      console.log(`${stat.status.padEnd(10)}: ${stat.count} 条`);
    });
    
    // 5. 查询是否有特定的导入数据（示例：最近10天的导入数据）
    console.log('\n📅 最近10天的导入数据：');
    const [recentImports] = await connection.execute(
      `SELECT DATE(importDate) as importDate, COUNT(*) as count 
       FROM waybill 
       WHERE importDate >= DATE_SUB(CURDATE(), INTERVAL 10 DAY) 
       GROUP BY DATE(importDate) 
       ORDER BY importDate DESC`
    );
    
    if (recentImports.length > 0) {
      recentImports.forEach(importStat => {
        console.log(`${importStat.importDate}: ${importStat.count} 条`);
      });
    } else {
      console.log('最近10天没有导入数据');
    }
    
    console.log('\n🔍 数据验证完成！');
    
  } catch (error) {
    console.error('❌ 查询失败：', error.message);
    console.error('→ 错误码：', error.code);
  } finally {
    if (connection) {
      await connection.end();
      console.log('\n🔌 数据库连接已关闭');
    }
  }
}

/**
 * 根据运单号查询特定运单
 * @param {string} deliveryOrderNo - 运单号
 */
async function queryWaybillByOrderNo(deliveryOrderNo) {
  let connection;
  try {
    // 1. 连接数据库
    connection = await mysql.createConnection(DB_CONFIG);
    
    // 2. 查询特定运单
    const [rows] = await connection.execute(
      'SELECT * FROM waybill WHERE deliveryOrderNo = ?',
      [deliveryOrderNo]
    );
    
    if (rows.length > 0) {
      console.log(`\n🔍 找到了 ${rows.length} 条运单号为 "${deliveryOrderNo}" 的记录：`);
      rows.forEach(row => {
        console.log(`\nID: ${row.id}`);
        console.log(`运单号: ${row.deliveryOrderNo}`);
        console.log(`运输ID: ${row.transportId}`);
        console.log(`状态: ${row.status}`);
        console.log(`目的地: ${row.destination}`);
        console.log(`客户: ${row.customerDescription}`);
        console.log(`产品: ${row.productName}`);
        console.log(`导入时间: ${row.importDate}`);
      });
    } else {
      console.log(`\n❌ 没有找到运单号为 "${deliveryOrderNo}" 的记录`);
    }
    
  } catch (error) {
    console.error('❌ 查询失败：', error.message);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

// 主函数
async function main() {
  console.log('🚀 运单数据查询工具');
  console.log('=' .repeat(50));
  
  await queryWaybillData();
  
  // 如果有命令行参数，则查询特定运单号
  const args = process.argv.slice(2);
  if (args.length > 0 && args[0] === '--order-no') {
    const deliveryOrderNo = args[1];
    if (deliveryOrderNo) {
      await queryWaybillByOrderNo(deliveryOrderNo);
    }
  }
  
  console.log('\n🎉 查询完成！');
}

// 执行查询
main();