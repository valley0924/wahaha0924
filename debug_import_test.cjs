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

async function testImport() {
  let connection;
  try {
    console.log('🔌 连接数据库...');
    connection = await mysql.createConnection(dbConfig);
    console.log('✅ 数据库连接成功');

    // 检查当前记录数
    const [countBefore] = await connection.execute('SELECT COUNT(*) as count FROM waybill');
    console.log(`📊 导入前记录数: ${countBefore[0].count}`);

    // 准备测试数据 - 模拟前端发送的数据格式
    const testWaybills = [
      {
        transportId: `DEBUG_TEST_${Date.now()}_1`,
        routeCode: 'TEST001',
        weight: 1.5,
        quantity: 100,
        status: '测试状态',
        companyName: '测试公司',
        importDate: new Date().toISOString().split('T')[0],
        deliveryOrderNo: 'DEL001',
        deliveryItemNo: '',
        r3DeliveryNo: '',
        orderNo: '',
        secondaryDispatch: '',
        dispatchTime: null,
        isAssigned: '',
        routeDescription: '',
        destination: '',
        productName: '',
        warehouseName: '',
        customerDescription: '',
        customerPhone: '',
        customerAddress: '',
        market: '',
        plannedQuantity: 0,
        plannedWeight: 0,
        plannedDeliveryTime: null,
        costCreationDate: null,
        palletMark: '',
        outboundType: '',
        assignedDriverCode: '',
        assignedDriverTime: null,
        driverCode: '',
        driverName: '',
        driverPhone: '',
        truckNo: '',
        shippingPostDate: null,
        pickupConfirmDate: null,
        theoreticalDistance: '',
        latestArrivalDate: null,
        arrivalDate: null,
        arrivalExceptionReason: '',
        arrivalExceptionNote: '',
        actualArrivalDate: null,
        arrivalOffsetDays: '',
        detentionMark: '',
        unloadingTime: null,
        receiptTime: null,
        dispatchId: '',
        receiptDate: null,
        receiptDateDisplay: null,
        receiptStatus: null,
        receiptImageName: null,
        receiptImageUrl: null,
        cargoHasDamage: false,
        cargoDamageDeductTarget: null,
        cargoDamageAmount: 0,
        receiptExpressFee: 0,
        unitPrice: 0,
        calculatedValue: 0,
        groupKey: null,
        summaryUnitPrice: 0,
        singleProductValue: 0
      }
    ];

    console.log(`📤 准备导入 ${testWaybills.length} 条测试数据`);

    await connection.beginTransaction();
    console.log('🔄 事务开始');

    let inserted = 0;
    let errors = 0;

    for (let i = 0; i < testWaybills.length; i++) {
      try {
        const waybill = testWaybills[i];
        console.log(`处理第${i + 1}条: ${waybill.transportId}`);

        // 检查是否已存在
        const [existing] = await connection.execute(
          'SELECT id FROM waybill WHERE transportId = ?',
          [waybill.transportId]
        );

        if (existing.length > 0) {
          console.log(`  ⚠️  记录已存在，跳过: ${waybill.transportId}`);
          continue;
        }

        // 插入新记录 - 使用与实际API相同的完整字段列表
        const [insertResult] = await connection.execute(`
          INSERT INTO waybill (
            status, deliveryOrderNo, deliveryItemNo, r3DeliveryNo, orderNo, transportId,
            companyName, secondaryDispatch, dispatchTime, isAssigned, routeCode, routeDescription,
            destination, productName, warehouseName, customerDescription, customerPhone,
            customerAddress, market, plannedQuantity, plannedWeight, plannedDeliveryTime,
            quantity, weight, costCreationDate, palletMark, outboundType, assignedDriverCode,
            assignedDriverTime, driverCode, driverName, driverPhone, truckNo, shippingPostDate,
            pickupConfirmDate, theoreticalDistance, latestArrivalDate, arrivalDate,
            arrivalExceptionReason, arrivalExceptionNote, actualArrivalDate, arrivalOffsetDays,
            detentionMark, unloadingTime, receiptTime, importDate, dispatchId, receiptDate,
            receiptDateDisplay, receiptStatus, receiptImageName, receiptImageUrl, cargoHasDamage,
            cargoDamageDeductTarget, cargoDamageAmount, receiptExpressFee, unitPrice,
            calculatedValue, groupKey, summaryUnitPrice, singleProductValue
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [
          waybill.status || '待处理', waybill.deliveryOrderNo || '', waybill.deliveryItemNo || '',
          waybill.r3DeliveryNo || '', waybill.orderNo || '', waybill.transportId.trim(),
          waybill.companyName || '', waybill.secondaryDispatch || '', waybill.dispatchTime,
          waybill.isAssigned || '', waybill.routeCode || '', waybill.routeDescription || '',
          waybill.destination || '', waybill.productName || '', waybill.warehouseName || '',
          waybill.customerDescription || '', waybill.customerPhone || '', waybill.customerAddress || '',
          waybill.market || '', waybill.plannedQuantity || 0, waybill.plannedWeight || 0,
          waybill.plannedDeliveryTime, waybill.quantity || 0, waybill.weight || 0,
          waybill.costCreationDate, waybill.palletMark || '', waybill.outboundType || '',
          waybill.assignedDriverCode || '', waybill.assignedDriverTime, waybill.driverCode || '',
          waybill.driverName || '', waybill.driverPhone || '', waybill.truckNo || '',
          waybill.shippingPostDate, waybill.pickupConfirmDate, waybill.theoreticalDistance || '',
          waybill.latestArrivalDate, waybill.arrivalDate, waybill.arrivalExceptionReason || '',
          waybill.arrivalExceptionNote || '', waybill.actualArrivalDate, waybill.arrivalOffsetDays || '',
          waybill.detentionMark || '', waybill.unloadingTime, waybill.receiptTime,
          waybill.importDate || new Date().toISOString().split('T')[0], waybill.dispatchId || '',
          waybill.receiptDate || null, waybill.receiptDateDisplay || null, waybill.receiptStatus || null,
          waybill.receiptImageName || null, waybill.receiptImageUrl || null, waybill.cargoHasDamage || false,
          waybill.cargoDamageDeductTarget || null, waybill.cargoDamageAmount || 0, waybill.receiptExpressFee || 0,
          waybill.unitPrice || 0, waybill.calculatedValue || 0, waybill.groupKey || null,
          waybill.summaryUnitPrice || 0, waybill.singleProductValue || 0
        ]);

        if (insertResult.affectedRows > 0) {
          inserted++;
          console.log(`  ✅ 插入成功: ${waybill.transportId}`);
        } else {
          console.log(`  ❌ 插入失败: ${waybill.transportId}`);
        }

      } catch (error) {
        errors++;
        console.error(`  💥 处理失败 [${i + 1}]:`, error.message);
      }
    }

    // 提交事务
    console.log('💾 提交事务...');
    await connection.commit();
    console.log('✅ 事务提交成功');

    // 检查导入后记录数
    const [countAfter] = await connection.execute('SELECT COUNT(*) as count FROM waybill');
    console.log(`📊 导入后记录数: ${countAfter[0].count}`);
    console.log(`📈 增加记录数: ${countAfter[0].count - countBefore[0].count}`);

    console.log('\n📋 导入统计:');
    console.log(`  总计: ${testWaybills.length}`);
    console.log(`  成功: ${inserted}`);
    console.log(`  错误: ${errors}`);

    // 验证刚插入的数据
    console.log('\n🔍 验证刚插入的数据:');
    for (const waybill of testWaybills) {
      const [verify] = await connection.execute(
        'SELECT id, transportId, routeCode, weight, quantity FROM waybill WHERE transportId = ?',
        [waybill.transportId]
      );
      if (verify.length > 0) {
        console.log(`  ✅ 验证成功: ${verify[0].transportId} (ID: ${verify[0].id})`);
      } else {
        console.log(`  ❌ 验证失败: ${waybill.transportId} 未找到`);
      }
    }

  } catch (error) {
    console.error('❌ 测试失败:', error.message);
    console.error('详细错误:', error);

    if (connection) {
      try {
        console.log('🔄 回滚事务...');
        await connection.rollback();
        console.log('✅ 事务回滚完成');
      } catch (rollbackError) {
        console.error('❌ 回滚失败:', rollbackError.message);
      }
    }
  } finally {
    if (connection) {
      await connection.end();
      console.log('🔌 数据库连接已关闭');
    }
  }
}

console.log('🚀 开始导入测试...\n');
testImport().then(() => {
  console.log('\n🎉 测试完成');
}).catch(error => {
  console.error('\n💥 测试过程中发生严重错误:', error);
});