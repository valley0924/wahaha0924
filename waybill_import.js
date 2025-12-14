// 运单数据导入脚本
import mysql from 'mysql2/promise';
import { DB_CONFIG } from './db.js';
import { generateMockWaybills } from './services/mockData.js';

/**
 * 将运单数据导入到MySQL数据库
 */
async function importWaybillsToDatabase() {
  let connection;
  try {
    // 1. 连接数据库
    connection = await mysql.createConnection(DB_CONFIG);
    console.log('✅ 成功连接到数据库');
    
    // 2. 获取mock数据
    const mockWaybills = generateMockWaybills();
    console.log(`📊 获取到 ${mockWaybills.length} 条运单数据`);
    
    // 3. 批量插入数据
    console.log('\n📥 开始批量插入数据...');
    
    // 定义插入SQL语句
    const insertSql = `INSERT INTO waybill (
      status,
      deliveryOrderNo,
      deliveryItemNo,
      r3DeliveryNo,
      orderNo,
      transportId,
      companyName,
      secondaryDispatch,
      dispatchTime,
      isAssigned,
      routeCode,
      routeDescription,
      destination,
      productName,
      warehouseName,
      customerDescription,
      customerPhone,
      customerAddress,
      market,
      plannedDeliveryTime,
      plannedWeight,
      plannedQuantity,
      quantity,
      weight,
      costCreationDate,
      palletMark,
      outboundType,
      assignedDriverCode,
      assignedDriverTime,
      driverCode,
      driverName,
      driverPhone,
      truckNo,
      shippingPostDate,
      pickupConfirmDate,
      theoreticalDistance,
      latestArrivalDate,
      arrivalDate,
      arrivalExceptionReason,
      arrivalExceptionNote,
      actualArrivalDate,
      arrivalOffsetDays,
      detentionMark,
      unloadingTime,
      receiptTime,
      importDate
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
    
    // 准备数据数组
    const dataToInsert = mockWaybills.map(waybill => [
      waybill.status,
      waybill.deliveryOrderNo,
      waybill.deliveryItemNo,
      waybill.r3DeliveryNo,
      waybill.orderNo,
      waybill.transportId,
      waybill.companyName,
      waybill.secondaryDispatch,
      waybill.dispatchTime,
      waybill.isAssigned,
      waybill.routeCode,
      waybill.routeDescription,
      waybill.destination,
      waybill.productName,
      waybill.warehouseName,
      waybill.customerDescription,
      waybill.customerPhone,
      waybill.customerAddress,
      waybill.market,
      waybill.plannedDeliveryTime,
      waybill.plannedWeight,
      waybill.plannedQuantity,
      waybill.quantity,
      waybill.weight,
      waybill.costCreationDate,
      waybill.palletMark,
      waybill.outboundType,
      waybill.assignedDriverCode,
      waybill.assignedDriverTime,
      waybill.driverCode,
      waybill.driverName,
      waybill.driverPhone,
      waybill.truckNo,
      waybill.shippingPostDate,
      waybill.pickupConfirmDate,
      waybill.theoreticalDistance,
      waybill.latestArrivalDate,
      waybill.arrivalDate,
      waybill.arrivalExceptionReason,
      waybill.arrivalExceptionNote,
      waybill.actualArrivalDate,
      waybill.arrivalOffsetDays,
      waybill.detentionMark,
      waybill.unloadingTime,
      waybill.receiptTime,
      waybill.importDate
    ]);
    
    // 执行批量插入
    const [result] = await connection.executeMany(insertSql, dataToInsert);
    console.log(`✅ 批量插入成功！共插入 ${result.affectedRows} 条记录`);
    
    // 4. 验证插入结果
    console.log('\n🔍 验证插入结果...');
    const [countResult] = await connection.execute('SELECT COUNT(*) as total FROM waybill');
    console.log(`📊 表中当前共有 ${countResult[0].total} 条记录`);
    
    // 5. 查询前几条数据
    console.log('\n📋 前5条记录：');
    const [sampleRows] = await connection.execute('SELECT id, deliveryOrderNo, transportId, status, destination FROM waybill ORDER BY id LIMIT 5');
    sampleRows.forEach(row => {
      console.log(`ID: ${row.id}, 运单号: ${row.deliveryOrderNo}, 运输ID: ${row.transportId}, 状态: ${row.status}, 目的地: ${row.destination}`);
    });
    
    console.log('\n🎉 运单数据导入完成！');
    
  } catch (error) {
    console.error('❌ 导入失败：', error.message);
    if (error.code === 'ER_DUP_ENTRY') {
      console.error('→ 错误原因：运输单号(transportId)重复，请确保每个运单的transportId唯一');
    } else {
      console.error('→ 错误码：', error.code);
    }
  } finally {
    if (connection) {
      await connection.end();
      console.log('\n🔌 数据库连接已关闭');
    }
  }
}

// 执行导入
importWaybillsToDatabase();