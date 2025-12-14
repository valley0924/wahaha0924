const http = require('http');

function testReceiptUpdate() {
  const postData = JSON.stringify({
    receiptStatus: '已获取',
    receiptDate: '2025-12-14',
    receiptImageName: 'test.jpg',
    receiptImageUrl: 'test-url',
    cargoHasDamage: 0,
    cargoDamageAmount: null,
    receiptExpressFee: '15.00'
  });

  const options = {
    hostname: 'localhost',
    port: 3003,
    path: '/api/waybills/915/receipt', // 使用存在的运单ID
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(postData)
    }
  };

  const req = http.request(options, (res) => {
    let data = '';
    
    res.on('data', (chunk) => {
      data += chunk;
    });
    
    res.on('end', () => {
      console.log('🔧 回单更新测试结果:');
      console.log('状态码:', res.statusCode);
      try {
        const json = JSON.parse(data);
        console.log('响应:', JSON.stringify(json, null, 2));
      } catch (e) {
        console.log('原始响应:', data);
      }
    });
  });

  req.on('error', (e) => {
    console.error('❌ 请求失败:', e.message);
  });

  req.setTimeout(5000, () => {
    req.destroy();
    console.error('❌ 请求超时');
  });

  req.write(postData);
  req.end();
}

console.log('🧪 开始测试回单更新接口...');
testReceiptUpdate();