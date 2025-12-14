const http = require('http');

function testReceiptUpdate() {
  const postData = JSON.stringify({
    receiptStatus: '已获取',
    receiptDate: '2025-12-14',
    receiptImageName: 'test.jpg',
    receiptImageUrl: 'test-url'
  });

  const options = {
    hostname: 'localhost',
    port: 3003,
    path: '/api/waybills/915/receipt',
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(postData)
    }
  };

  console.log('🚀 发送PUT请求到 http://localhost:3003/api/waybills/915/receipt');
  console.log('📦 数据:', postData);

  const req = http.request(options, (res) => {
    console.log('📡 响应状态码:', res.statusCode);
    console.log('📋 响应头:', res.headers);
    
    let data = '';
    
    res.on('data', (chunk) => {
      data += chunk;
    });
    
    res.on('end', () => {
      console.log('📄 响应数据:');
      try {
        const json = JSON.parse(data);
        console.log(JSON.stringify(json, null, 2));
      } catch (e) {
        console.log('原始响应:', data);
      }
    });
  });

  req.on('error', (e) => {
    console.error('❌ 请求失败:', e.message);
  });

  req.setTimeout(10000, () => {
    req.destroy();
    console.error('❌ 请求超时');
  });

  req.write(postData);
  req.end();
}

testReceiptUpdate();