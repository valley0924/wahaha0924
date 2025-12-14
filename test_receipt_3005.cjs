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
    port: 3005,
    path: '/api/waybills/915/receipt',
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(postData)
    }
  };

  console.log('🚀 测试3005端口...');

  const req = http.request(options, (res) => {
    console.log('📡 响应状态码:', res.statusCode);
    
    let data = '';
    res.on('data', chunk => data += chunk);
    res.on('end', () => {
      try {
        const json = JSON.parse(data);
        console.log('✅ 成功响应:', JSON.stringify(json, null, 2));
      } catch (e) {
        console.log('❌ 响应解析失败:', data);
      }
    });
  });

  req.on('error', e => console.error('❌ 请求失败:', e.message));
  req.setTimeout(5000, () => req.destroy());

  req.write(postData);
  req.end();
}

testReceiptUpdate();