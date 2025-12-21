const mysql = require('mysql2/promise');

async function testInsert() {
  const connection = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'wahaha092425',
    database: 'database_wahaha0924'
  });

  const values = [
    '测试', '', '', '', '', 'TEST009', '', '', null, '', 'TEST', '', '', '', '', '', '', '', '', null, null, null, 1, 1.0, null, '', '', '', null, '', '', '', '', null, null, '', null, null, '', '', '', '', '', null, null, '2025-12-14', null, null, null, null, null, null, false, null, null, null, null, null, null, null, ''
  ];

  console.log('Values length:', values.length);

  const sql = `INSERT INTO waybill (
    status, deliveryOrderNo, deliveryItemNo, r3DeliveryNo, orderNo, transportId,
    companyName, secondaryDispatch, dispatchTime, isAssigned, routeCode, routeDescription,
    destination, productName, warehouseName, customerDescription, customerPhone, customerAddress,
    market, plannedDeliveryTime, plannedWeight, plannedQuantity, quantity, weight,
    costCreationDate, palletMark, outboundType, assignedDriverCode, assignedDriverTime,
    driverCode, driverName, driverPhone, truckNo, shippingPostDate, pickupConfirmDate,
    theoreticalDistance, latestArrivalDate, arrivalDate, arrivalExceptionReason,
    arrivalExceptionNote, actualArrivalDate, arrivalOffsetDays, detentionMark,
    unloadingTime, receiptTime, importDate, dispatchId, receiptDate, receiptDateDisplay,
    receiptStatus, receiptImageName, receiptImageUrl, cargoHasDamage,
    cargoDamageDeductTarget, cargoDamageAmount, receiptExpressFee, unitPrice,
    calculatedValue, groupKey, summaryUnitPrice, singleProductValue
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;

  try {
    const result = await connection.execute(sql, values);
    console.log('Insert successful:', result);
  } catch (error) {
    console.error('Insert failed:', error);
  } finally {
    await connection.end();
  }
}

testInsert();