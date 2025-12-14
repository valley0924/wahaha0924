// 字段映射诊断脚本
import mysql from 'mysql2/promise';
import { DB_CONFIG } from './db.js';

async function diagnoseFieldMapping() {
  let connection;
  try {
    connection = await mysql.createConnection(DB_CONFIG);
    console.log('✅ 连接数据库成功');

    // 1. 检查表结构
    console.log('\n📋 检查数据库表结构...');
    const [columns] = await connection.execute('DESCRIBE waybill');
    console.log(`发现 ${columns.length} 个字段:`);
    columns.forEach(col => {
      console.log(`  - ${col.Field} (${col.Type})`);
    });

    // 2. 检查数据量
    console.log('\n📊 检查数据量...');
    const [countResult] = await connection.execute('SELECT COUNT(*) as total FROM waybill');
    console.log(`表中现有 ${countResult[0].total} 条记录`);

    // 3. 检查新增字段的数据分布
    if (countResult[0].total > 0) {
      console.log('\n🔍 检查新增字段的数据分布...');
      const newFields = [
        'receiptDate', 'receiptStatus', 'receiptImageName', 'receiptImageUrl',
        'summaryUnitPrice', 'singleProductValue', 'cargoHasDamage',
        'cargoDamageDeductTarget', 'cargoDamageAmount', 'receiptExpressFee'
      ];

      for (const field of newFields) {
        const [fieldResult] = await connection.execute(
          `SELECT COUNT(*) as count, COUNT(${field}) as nonNullCount FROM waybill`
        );
        const nullCount = fieldResult[0].count - fieldResult[0].nonNullCount;
        console.log(`  ${field}: ${fieldResult[0].nonNullCount} 有值, ${nullCount} 为空`);
      }
    }

    // 4. 检查是否有无效的transportId
    console.log('\n🚫 检查无效的transportId...');
    const [invalidResult] = await connection.execute(
      'SELECT COUNT(*) as count FROM waybill WHERE transportId IS NULL OR transportId = ""'
    );
    if (invalidResult[0].count > 0) {
      console.log(`⚠️  发现 ${invalidResult[0].count} 条记录的transportId为空`);
    } else {
      console.log('✅ 所有记录的transportId都有效');
    }

    console.log('\n🎉 诊断完成！');

  } catch (error) {
    console.error('❌ 诊断失败:', error);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

diagnoseFieldMapping();