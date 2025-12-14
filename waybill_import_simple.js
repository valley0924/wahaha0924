// 简化版运单数据导入脚本
import mysql from 'mysql2/promise';
import { DB_CONFIG } from './db.js';

/**
 * 生成测试运单数据
 */
function generateTestWaybills() {
  return [
    {
      status: '已完成',
      deliveryOrderNo: '110873101',
      deliveryItemNo: '1',
      r3DeliveryNo: '002224647207216083',
      orderNo: '10006593',
      transportId: '10006593',
      companyName: '杭州运输公司',
      secondaryDispatch: '是',
      dispatchTime: '2025-05-01',
      isAssigned: '是',
      routeCode: 'HZZA12',
      routeDescription: '杭州-萧山',
      destination: '杭州市萧山区',
      productName: '商超版纯净水',
      warehouseName: '恒枫饮料仓库',
      customerDescription: '杭州金莱食品',
      customerPhone: '138580700',
      customerAddress: '浙江省杭州市',
      market: '浙北市场',
      plannedDeliveryTime: '2025-05-01',
      plannedWeight: 2160,
      plannedQuantity: 15.984,
      quantity: 2160,
      weight: 15.984,
      costCreationDate: '2025-04-30',
      palletMark: '散货',
      outboundType: '散货',
      assignedDriverCode: '3313453',
      assignedDriverTime: '2025-05-01 08:30:00',
      driverCode: '3313453',
      driverName: '高远武',
      driverPhone: '13735485800',
      truckNo: '浙A62F10',
      shippingPostDate: '2025-05-01',
      pickupConfirmDate: '2025-05-01',
      theoreticalDistance: '8.32',
      latestArrivalDate: '2025-05-01',
      arrivalDate: '2025-05-01',
      arrivalExceptionReason: '客户临时指定位置不符',
      arrivalExceptionNote: '浙江省绍兴市',
      actualArrivalDate: '2025-05-03',
      arrivalOffsetDays: '8.32',
      detentionMark: 'N',
      unloadingTime: '13:22:15',
      receiptTime: '2025-05-03',
      importDate: '2025-05-01'
    },
    {
      status: '运输中',
      deliveryOrderNo: '110873102',
      deliveryItemNo: '2',
      r3DeliveryNo: '002224647207216084',
      orderNo: '10006594',
      transportId: '10006594',
      companyName: '杭州运输公司',
      secondaryDispatch: '否',
      dispatchTime: '2025-05-02',
      isAssigned: '是',
      routeCode: 'HZNB01',
      routeDescription: '杭州-宁波',
      destination: '宁波市海曙区',
      productName: '饮用天然水',
      warehouseName: '恒枫饮料仓库',
      customerDescription: '宁波商贸有限公司',
      customerPhone: '139580700',
      customerAddress: '浙江省宁波市',
      market: '浙东市场',
      plannedDeliveryTime: '2025-05-02',
      plannedWeight: 3240,
      plannedQuantity: 23.976,
      quantity: 3240,
      weight: 23.976,
      costCreationDate: '2025-05-01',
      palletMark: '托盘',
      outboundType: '整箱',
      assignedDriverCode: '3313454',
      assignedDriverTime: '2025-05-02 09:00:00',
      driverCode: '3313454',
      driverName: '李明',
      driverPhone: '13835485800',
      truckNo: '浙A73G20',
      shippingPostDate: '2025-05-02',
      pickupConfirmDate: '2025-05-02',
      theoreticalDistance: '150.5',
      latestArrivalDate: '2025-05-03',
      arrivalDate: null,
      arrivalExceptionReason: null,
      arrivalExceptionNote: null,
      actualArrivalDate: null,
      arrivalOffsetDays: null,
      detentionMark: 'N',
      unloadingTime: null,
      receiptTime: null,
      importDate: '2025-05-02'
    },
    {
      status: '待分配',
      deliveryOrderNo: '110873103',
      deliveryItemNo: '3',
      r3DeliveryNo: '002224647207216085',
      orderNo: '10006595',
      transportId: '10006595',
      companyName: '杭州运输公司',
      secondaryDispatch: '否',
      dispatchTime: '2025-05-03',
      isAssigned: '否',
      routeCode: 'HZWH03',
      routeDescription: '杭州-温州',
      destination: '温州市鹿城区',
      productName: '瓶装矿泉水',
      warehouseName: '恒枫饮料仓库',
      customerDescription: '温州连锁超市',
      customerPhone: '137580700',
      customerAddress: '浙江省温州市',
      market: '浙南市场',
      plannedDeliveryTime: '2025-05-03',
      plannedWeight: 4320,
      plannedQuantity: 31.968,
      quantity: 4320,
      weight: 31.968,
      costCreationDate: '2025-05-02',
      palletMark: '托盘',
      outboundType: '整箱',
      assignedDriverCode: null,
      assignedDriverTime: null,
      driverCode: null,
      driverName: null,
      driverPhone: null,
      truckNo: null,
      shippingPostDate: '2025-05-03',
      pickupConfirmDate: null,
      theoreticalDistance: '280.8',
      latestArrivalDate: '2025-05-04',
      arrivalDate: null,
      arrivalExceptionReason: null,
      arrivalExceptionNote: null,
      actualArrivalDate: null,
      arrivalOffsetDays: null,
      detentionMark: 'N',
      unloadingTime: null,
      receiptTime: null,
      importDate: '2025-05-03'
    }
  ];
}

/**
 * 将运单数据导入到MySQL数据库
 */
async function importWaybillsToDatabase() {
  let connection;
  try {
    // 1. 连接数据库
    connection = await mysql.createConnection(DB_CONFIG);
    console.log('✅ 成功连接到数据库');
    
    // 2. 获取测试数据
    const testWaybills = generateTestWaybills();
    console.log(`📊 获取到 ${testWaybills.length} 条测试运单数据`);
    
    // 3. 批量插入数据
    console.log('\n📥 开始批量插入数据...');
    
    // 执行批量插入（使用事务）
    await connection.beginTransaction();
    let insertedCount = 0;
    
    for (const waybill of testWaybills) {
      // 过滤掉值为null或undefined的字段
      const validFields = Object.entries(waybill)
        .filter(([key, value]) => value !== null && value !== undefined && key !== 'id') // 排除id（自增）
        .reduce((acc, [key, value]) => {
          acc.keys.push(key);
          acc.values.push(value);
          return acc;
        }, { keys: [], values: [] });
      
      if (validFields.keys.length === 0) {
        continue; // 跳过没有有效字段的记录
      }
      
      // 动态生成SQL语句 - 包含所有字段
      const insertSql = `INSERT INTO waybill (
        status, deliveryOrderNo, deliveryItemNo, r3DeliveryNo, orderNo, 
        transportId, companyName, secondaryDispatch, dispatchTime, isAssigned, 
        routeCode, routeDescription, destination, productName, warehouseName, 
        customerDescription, customerPhone, customerAddress, market, plannedDeliveryTime, 
        plannedWeight, plannedQuantity, quantity, weight, costCreationDate, palletMark, 
        outboundType, assignedDriverCode, assignedDriverTime, driverCode, driverName, 
        driverPhone, truckNo, shippingPostDate, pickupConfirmDate, theoreticalDistance, 
        latestArrivalDate, arrivalDate, arrivalExceptionReason, arrivalExceptionNote, 
        actualArrivalDate, arrivalOffsetDays, detentionMark, unloadingTime, receiptTime, 
        importDate, receiptDate, receiptStatus, receiptImageName, receiptImageUrl, 
        cargoHasDamage, cargoDamageDeductTarget, cargoDamageAmount, receiptExpressFee,
        summaryUnitPrice, singleProductValue
      ) VALUES (
        ${validFields.keys.map(() => '?').join(', ')}
      )`;
      
      // 确保所有字段都有值，没有的设为null
      const allFieldsValues = [
        waybill.status || null,
        waybill.deliveryOrderNo || null,
        waybill.deliveryItemNo || null,
        waybill.r3DeliveryNo || null,
        waybill.orderNo || null,
        waybill.transportId || null,
        waybill.companyName || null,
        waybill.secondaryDispatch || null,
        waybill.dispatchTime || null,
        waybill.isAssigned || null,
        waybill.routeCode || null,
        waybill.routeDescription || null,
        waybill.destination || null,
        waybill.productName || null,
        waybill.warehouseName || null,
        waybill.customerDescription || null,
        waybill.customerPhone || null,
        waybill.customerAddress || null,
        waybill.market || null,
        waybill.plannedDeliveryTime || null,
        waybill.plannedWeight || null,
        waybill.plannedQuantity || null,
        waybill.quantity || null,
        waybill.weight || null,
        waybill.costCreationDate || null,
        waybill.palletMark || null,
        waybill.outboundType || null,
        waybill.assignedDriverCode || null,
        waybill.assignedDriverTime || null,
        waybill.driverCode || null,
        waybill.driverName || null,
        waybill.driverPhone || null,
        waybill.truckNo || null,
        waybill.shippingPostDate || null,
        waybill.pickupConfirmDate || null,
        waybill.theoreticalDistance || null,
        waybill.latestArrivalDate || null,
        waybill.arrivalDate || null,
        waybill.arrivalExceptionReason || null,
        waybill.arrivalExceptionNote || null,
        waybill.actualArrivalDate || null,
        waybill.arrivalOffsetDays || null,
        waybill.detentionMark || null,
        waybill.unloadingTime || null,
        waybill.receiptTime || null,
        waybill.importDate || new Date().toISOString().slice(0, 19).replace('T', ' '),
        waybill.receiptDate || null,
        waybill.receiptStatus || null,
        waybill.receiptImageName || null,
        waybill.receiptImageUrl || null,
        waybill.cargoHasDamage || null,
        waybill.cargoDamageDeductTarget || null,
        waybill.cargoDamageAmount || null,
        waybill.receiptExpressFee || null,
        waybill.summaryUnitPrice || null,
        waybill.singleProductValue || null
      ];

      // 执行插入
      const [result] = await connection.execute(insertSql, allFieldsValues);
      insertedCount += result.affectedRows;
    }
    
    await connection.commit();
    console.log(`✅ 批量插入成功！共插入 ${insertedCount} 条记录`);
    
    // 4. 验证插入结果
    console.log('\n🔍 验证插入结果...');
    const [countResult] = await connection.execute('SELECT COUNT(*) as total FROM waybill');
    console.log(`📊 表中当前共有 ${countResult[0].total} 条记录`);
    
    // 5. 查询前几条数据
    console.log('\n📋 前5条记录：');
    const [sampleRows] = await connection.execute('SELECT id, deliveryOrderNo, transportId, status, destination FROM waybill ORDER BY id DESC LIMIT 5');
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