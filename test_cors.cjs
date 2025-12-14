const http = require('http');

// 模拟前端跨域请求
function testCors() {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 3003,
      path: '/api/waybills',
      method: 'GET',
      headers: {
        'Origin': 'http://localhost:3000',
        'Referer': 'http://localhost:3000/',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      }
    };

    const req = http.request(options, (res) => {
      let data = '';
      
      console.log('📡 响应状态码:', res.statusCode);
      console.log('🔧 CORS头部:', res.headers['access-control-allow-origin']);
      console.log('🔧 所有响应头:', res.headers);
      
      res.on('data', (chunk) => {
        data += chunk;
      });
      
      res.on('end', () => {
        try {
          const jsonData = JSON.parse(data);
          resolve({
            statusCode: res.statusCode,
            headers: res.headers,
            data: jsonData
          });
        } catch (e) {
          resolve({
            statusCode: res.statusCode,
            headers: res.headers,
            raw: data
          });
        }
      });
    });

    req.on('error', (e) => {
      reject(e);
    });

    req.setTimeout(5000, () => {
      req.destroy();
      reject(new Error('请求超时'));
    });

    req.end();
  });
}

async function main() {
  console.log('🔍 测试CORS配置...');
  
  try {
    const result = await testCors();
    
    console.log('\n✅ 请求成功');
    console.log('📊 状态码:', result.statusCode);
    console.log('🔧 CORS允许源:', result.headers['access-control-allow-origin']);
    console.log('📄 数据记录数:', result.data?.data?.records?.length || 0);
    
  } catch (error) {
    console.error('❌ 测试失败:', error.message);
  }
}

main().catch(console.error);