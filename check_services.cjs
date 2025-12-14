const http = require('http');

function checkPort(port, serviceName) {
  return new Promise((resolve) => {
    const req = http.get(`http://localhost:${port}`, (res) => {
      console.log(`✅ ${serviceName} (端口 ${port}): 运行中 (${res.statusCode})`);
      resolve(true);
    });
    
    req.on('error', () => {
      console.log(`❌ ${serviceName} (端口 ${port}): 未运行`);
      resolve(false);
    });
    
    req.setTimeout(2000, () => {
      req.destroy();
      console.log(`⏰ ${serviceName} (端口 ${port}): 超时`);
      resolve(false);
    });
  });
}

async function checkAllServices() {
  console.log('🔍 检查服务状态...\n');
  
  const backendRunning = await checkPort(3003, '后端API服务');
  const frontendRunning = await checkPort(5173, '前端开发服务器');
  
  console.log('\n📋 服务状态汇总:');
  console.log(`   后端API (3003): ${backendRunning ? '✅ 正常' : '❌ 停止'}`);
  console.log(`   前端服务 (5173): ${frontendRunning ? '✅ 正常' : '❌ 停止'}`);
  
  if (!backendRunning) {
    console.log('\n🔧 解决方案: 启动后端服务');
    console.log('   cd d:/TS/qwen3/wahaha0924');
    console.log('   node server/index.js');
  }
  
  if (!frontendRunning) {
    console.log('\n🔧 解决方案: 启动前端服务');
    console.log('   cd d:/TS/qwen3/wahaha0924');
    console.log('   npm run dev');
  }
  
  if (backendRunning && frontendRunning) {
    console.log('\n🎉 所有服务都在运行！');
    console.log('   前端地址: http://localhost:5173');
    console.log('   后端API: http://localhost:3003/api/health');
  }
}

checkAllServices();