const http = require('http');
const mysql = require('mysql2/promise');

const dbConfig = {
  host: 'localhost',
  port: 3306,
  user: 'root',
  password: 'wahaha092425',
  database: 'database_wahaha0924',
  charset: 'utf8mb4'
};

async function checkDatabase() {
  try {
    const connection = await mysql.createConnection(dbConfig);
    const [rows] = await connection.execute('SELECT 1 as test');
    await connection.end();
    return { status: 'OK', message: '数据库连接正常' };
  } catch (error) {
    return { status: 'ERROR', message: `数据库连接失败: ${error.message}` };
  }
}

async function checkBackendAPI() {
  return new Promise((resolve) => {
    const req = http.get('http://localhost:3003/api/waybills', (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const response = JSON.parse(data);
          if (res.statusCode === 200 && response.success) {
            resolve({ status: 'OK', message: `后端API正常，返回${response.data?.records?.length || 0}条记录` });
          } else {
            resolve({ status: 'ERROR', message: `API响应异常: ${res.statusCode}` });
          }
        } catch (e) {
          resolve({ status: 'ERROR', message: 'API响应格式错误' });
        }
      });
    });
    
    req.on('error', () => {
      resolve({ status: 'ERROR', message: '后端API连接失败' });
    });
    req.setTimeout(3000, () => {
      req.destroy();
      resolve({ status: 'ERROR', message: 'API请求超时' });
    });
  });
}

async function main() {
  console.log('🏥 娃哈系统健康检查');
  console.log('='.repeat(30));
  
  const [dbStatus, apiStatus] = await Promise.all([
    checkDatabase(),
    checkBackendAPI()
  ]);
  
  console.log('\n📊 检查结果:');
  console.log(`数据库: ${dbStatus.status} - ${dbStatus.message}`);
  console.log(`后端API: ${apiStatus.status} - ${apiStatus.message}`);
  
  const allOk = dbStatus.status === 'OK' && apiStatus.status === 'OK';
  
  console.log('\n' + '='.repeat(30));
  console.log(`总体状态: ${allOk ? '✅ 系统正常' : '❌ 系统异常'}`);
  
  if (!allOk) {
    console.log('\n🔧 建议操作:');
    if (dbStatus.status !== 'OK') {
      console.log('- 检查MySQL服务状态');
      console.log('- 验证数据库配置');
    }
    if (apiStatus.status !== 'OK') {
      console.log('- 启动后端服务: node server.cjs');
      console.log('- 检查端口3003是否被占用');
    }
  }
  
  process.exit(allOk ? 0 : 1);
}

if (require.main === module) {
  main().catch(console.error);
}