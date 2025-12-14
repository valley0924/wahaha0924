// 数据同步脚本 - 将JSON文件中的运单数据同步到MySQL数据库
import mysql from 'mysql2/promise';
import { DB_CONFIG } from './db.js';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

/**
 * 将运单数据同步到数据库
 * @param {Array} waybills - 运单数据数组
 */
async function syncWaybillsToDatabase(waybills) {
  let connection;
  try {
    // 1. 连接数据库
    connection = await mysql.createConnection(DB_CONFIG);
    console.log('✅ 成功连接到数据库');
    
    // 2. 清空现有数据（可选，根据需求）
    console.log('📊 开始清空现有运单数据...');
    await connection.execute('DELETE FROM waybill');
    console.log('✅ 现有运单数据已清空');
    
    // 3. 批量插入数据
    console.log(`\n🚀 开始同步 ${waybills.length} 条运单数据...`);
    
    // 使用事务提高插入性能
    await connection.beginTransaction();
    
    let insertedCount = 0;
    const batchSize = 100; // 每批处理100条记录
    
    for (let i = 0; i < waybills.length; i += batchSize) {
      const batch = waybills.slice(i, i + batchSize);
      
      for (const waybill of batch) {
        // 动态构建SQL语句，只插入有值的字段
        const fields = [];
        const values = [];
        const placeholders = [];
        
        // 遍历运单对象的所有属性
        for (const [key, value] of Object.entries(waybill)) {
          // 跳过id（自增主键）和系统内部字段
          if (key === 'id' || key === 'receiptDateDisplay') continue;
          
          // 只添加有值的字段
          if (value !== null && value !== undefined && value !== '') {
            // 处理日期时间字段，确保格式符合MySQL datetime要求 (YYYY-MM-DD HH:MM:SS)
            let processedValue = value;
            
            // 检查是否是日期时间相关字段
            const dateTimeFields = [
              'dispatchTime', 'plannedDeliveryTime', 'costCreationDate', 'assignedDriverTime', 
              'shippingPostDate', 'pickupConfirmDate', 'latestArrivalDate', 'arrivalDate', 
              'actualArrivalDate', 'receiptTime', 'importDate'
            ];
            
            if (typeof value === 'string') {
              // 处理字符串长度限制，确保不超过数据库表定义的长度
              const fieldLengths = {
                status: 50,
                deliveryOrderNo: 50,
                deliveryItemNo: 50,
                r3DeliveryNo: 50,
                orderNo: 50,
                transportId: 50,
                companyName: 100,
                secondaryDispatch: 10,
                isAssigned: 10,
                routeCode: 20,
                routeDescription: 100,
                destination: 100,
                productName: 100,
                warehouseName: 100,
                customerDescription: 100,
                customerPhone: 20,
                customerAddress: 200,
                market: 50,
                costCreationDate: 50,
                palletMark: 50,
                outboundType: 50,
                assignedDriverCode: 20,
                driverCode: 20,
                driverName: 50,
                driverPhone: 20,
                truckNo: 20,
                theoreticalDistance: 10,
                arrivalExceptionReason: 100,
                arrivalExceptionNote: 100,
                arrivalOffsetDays: 10,
                detentionMark: 10
              };
              
              // 如果字段有长度限制，截断字符串
              if (fieldLengths[key]) {
                processedValue = processedValue.substring(0, fieldLengths[key]);
              }
              
              // 处理日期时间字段
              if (dateTimeFields.includes(key)) {
                // 匹配时间格式（HH:MM:SS 或 HH:MM）
                const timeOnlyRegex = /^\d{1,2}:\d{2}(:\d{2})?$/;
                if (timeOnlyRegex.test(value)) {
                  // 只包含时间的字符串，添加当前日期作为默认日期
                  const today = new Date().toISOString().split('T')[0];
                  processedValue = `${today} ${value}`;
                } else if (value.length === 10 && value.includes('-')) {
                  // 只包含日期的字符串（YYYY-MM-DD），添加默认时间
                  processedValue = `${value} 00:00:00`;
                } else if (isNaN(Date.parse(value))) {
                  // 如果不是有效的日期时间格式，跳过该字段
                  console.warn(`跳过无效的日期时间字段 ${key}: ${value}`);
                  continue;
                } else if (value.length < 19) {
                  // 可能是其他格式的日期时间，尝试解析为Date对象
                  const date = new Date(value);
                  if (!isNaN(date.getTime())) {
                    processedValue = date.toISOString().slice(0, 19).replace('T', ' ');
                  } else {
                    // 如果解析失败，跳过该字段
                    console.warn(`跳过无法解析的日期时间字段 ${key}: ${value}`);
                    continue;
                  }
                }
              }
            }
            
            fields.push(key);
            values.push(processedValue);
            placeholders.push('?');
          }
        }
        
        if (fields.length === 0) continue;
        
        // 构建SQL语句，使用ON DUPLICATE KEY UPDATE处理重复的transportId
        const updateFields = fields.map(field => `${field} = VALUES(${field})`);
        const sql = `INSERT INTO waybill (${fields.join(', ')}) VALUES (${placeholders.join(', ')}) ON DUPLICATE KEY UPDATE ${updateFields.join(', ')}`;
        
        // 执行插入
        await connection.execute(sql, values);
        insertedCount++;
        
        // 显示进度
        if (insertedCount % 50 === 0) {
          console.log(`🔄 已同步 ${insertedCount}/${waybills.length} 条记录`);
        }
      }
    }
    
    // 提交事务
    await connection.commit();
    
    console.log(`✅ 数据同步完成！共插入 ${insertedCount} 条运单记录`);
    
    // 4. 验证同步结果
    const [countResult] = await connection.execute('SELECT COUNT(*) as total FROM waybill');
    const totalRecords = countResult[0].total;
    console.log(`📊 数据库中运单总数：${totalRecords} 条`);
    
  } catch (error) {
    console.error('❌ 数据同步失败：', error.message);
    if (connection) {
      await connection.rollback();
      console.log('⚠️  已回滚事务');
    }
    throw error;
  } finally {
    if (connection) {
      await connection.end();
      console.log('🔌 数据库连接已关闭');
    }
  }
}

/**
 * 主函数
 */
async function main() {
  console.log('🚀 数据同步工具');
  console.log('=' .repeat(50));
  
  try {
    // 获取脚本运行目录（处理ES6模块的__dirname问题）
    const __filename = fileURLToPath(import.meta.url);
    const __dirname = path.dirname(__filename);
    
    // 1. 获取命令行参数中的JSON文件路径
    const args = process.argv.slice(2);
    let jsonFilePath;
    
    if (args.length === 0) {
      // 默认查找当前目录下的waybills_*.json文件
      console.log('🔍 正在查找当前目录下的运单JSON文件...');
      const files = await fs.readdir(__dirname);
      const waybillFiles = files.filter(file => file.startsWith('waybills_') && file.endsWith('.json'));
      
      if (waybillFiles.length === 0) {
        console.error('❌ 未找到运单JSON文件！请指定文件路径或确保当前目录下有waybills_*.json文件。');
        console.error('💡 使用方法：node sync_to_database.js <json文件路径>');
        process.exit(1);
      } else if (waybillFiles.length > 1) {
        console.warn(`⚠️  找到多个JSON文件，将使用最新的一个: ${waybillFiles[waybillFiles.length - 1]}`);
        jsonFilePath = path.join(__dirname, waybillFiles[waybillFiles.length - 1]);
      } else {
        jsonFilePath = path.join(__dirname, waybillFiles[0]);
      }
    } else {
      // 使用命令行指定的文件路径
      jsonFilePath = path.resolve(__dirname, args[0]);
    }
    
    // 2. 读取JSON文件内容
    console.log(`📥 正在读取JSON文件：${jsonFilePath}`);
    const jsonContent = await fs.readFile(jsonFilePath, 'utf8');
    const waybills = JSON.parse(jsonContent);
    
    if (!Array.isArray(waybills)) {
      console.error('❌ JSON文件格式错误：必须是运单数据数组！');
      process.exit(1);
    }
    
    console.log(`📊 获取到 ${waybills.length} 条运单数据`);
    
    // 3. 同步到数据库
    await syncWaybillsToDatabase(waybills);
    
    console.log('\n🎉 数据同步成功！');
    console.log(`📝 已将 ${waybills.length} 条运单数据从JSON文件同步到数据库。`);
    
  } catch (error) {
    console.error('❌ 数据同步失败！');
    console.error('详细错误：', error);
    process.exit(1);
  }
}

// 执行同步
main();