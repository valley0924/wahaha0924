const http = require('http');

// 测试产值计算API
function testValueCalculation() {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 3005,
      path: '/api/calculate/output',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      }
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

    req.setTimeout(30000, () => { // 30秒超时
      req.destroy();
      reject(new Error('请求超时'));
    });

    req.end();
  });
}

async function main() {
  console.log('🔍 开始产值计算API测试...');

  try {
    console.log('\n📊 测试产值计算接口...');
    const result = await testValueCalculation();

    if (result.success) {
      console.log('✅ 产值计算成功');
      console.log('📈 计算统计:', result.data?.summary || {});
      console.log('📋 返回的运单数量:', result.data?.waybills?.length || 0);
      console.log('📊 分组结果数量:', result.data?.results?.length || 0);

      if (result.data?.results?.length > 0) {
        console.log('📝 第一个分组结果示例:', result.data.results[0]);
      }

      if (result.data?.waybills?.length > 0) {
        console.log('📦 第一条运单产值信息:', {
          transportId: result.data.waybills[0].transportId,
          groupKey: result.data.waybills[0].groupKey,
          summaryUnitPrice: result.data.waybills[0].summaryUnitPrice,
          singleProductValue: result.data.waybills[0].singleProductValue
        });
      }
    } else {
      console.log('❌ 产值计算失败');
      console.log('错误信息:', result);
    }

  } catch (error) {
    console.error('❌ 测试失败:', error.message);
  }
}

main().catch(console.error);