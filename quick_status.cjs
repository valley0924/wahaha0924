const http = require('http');

async function checkService(port, name) {
  return new Promise((resolve) => {
    const req = http.get(`http://localhost:${port}`, (res) => {
      resolve({ status: 'OK', port, name });
    });
    
    req.on('error', () => {
      resolve({ status: 'ERROR', port, name });
    });
    req.setTimeout(1000, () => {
      req.destroy();
      resolve({ status: 'TIMEOUT', port, name });
    });
  });
}

async function main() {
  const [backend, frontend] = await Promise.all([
    checkService(3003, '后端API'),
    checkService(3000, '前端应用')
  ]);
  
  console.log('🚀 娃哈系统状态');
  console.log('='.repeat(20));
  console.log(`后端API (3003): ${backend.status}`);
  console.log(`前端应用 (3000): ${frontend.status}`);
  
  if (backend.status === 'OK' && frontend.status === 'OK') {
    console.log('\n✅ 系统已完全启动！');
    console.log('📱 访问: http://localhost:3000/#/waybills');
  } else {
    console.log('\n⏳ 服务正在启动中...');
  }
}

main().catch(console.error);