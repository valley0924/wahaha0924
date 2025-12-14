const http = require('http');

// 测试API响应
function testApi() {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 3003,
      path: '/api/waybills',
      method: 'GET'
    };

    const req = http.request(options, (res) => {
      let data = '';
      
      res.on('data', (chunk) => {
        data += chunk;
      });
      
      res.on('end', () => {
        try {
          const jsonData = JSON.parse(data);
          resolve(jsonData);
        } catch (e) {
          resolve({ raw: data });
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

// 测试健康检查
function testHealth() {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 3003,
      path: '/api/health',
      method: 'GET'
    };

    const req = http.request(options, (res) => {
      let data = '';
      
      res.on('data', (chunk) => {
        data += chunk;
      });
      
      res.on('end', () => {
        try {
          const jsonData = JSON.parse(data);
          resolve(jsonData);
        } catch (e) {
          resolve({ raw: data });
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
  console.log('🔍 开始API测试...');
  
  try {
    // 测试健康检查
    console.log('\n📡 测试健康检查...');
    const health = await testHealth();
    console.log('健康检查结果:', JSON.stringify(health, null, 2));
    
    // 测试运单API
    console.log('\n📋 测试运单API...');
    const waybills = await testApi();
    console.log('运单API结果:');
    
    if (waybills.success) {
      console.log('✅ API调用成功');
      console.log('📊 记录数量:', waybills.data?.records?.length || 0);
      console.log('📄 分页信息:', waybills.data?.pagination || {});
      
      if (waybills.data?.records?.length > 0) {
        console.log('📝 第一条记录示例:', {
          transportId: waybills.data.records[0].transportId,
          sender: waybills.data.records[0].sender,
          receiver: waybills.data.records[0].receiver
        });
      }
    } else {
      console.log('❌ API调用失败');
      console.log('错误信息:', waybills);
    }
    
  } catch (error) {
    console.error('❌ 测试失败:', error.message);
  }
}

main().catch(console.error);