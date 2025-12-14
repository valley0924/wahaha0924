const mysql = require('mysql2/promise');

// 数据库配置
const dbConfig = {
  host: 'localhost',
  port: 3306,
  user: 'root',
  password: 'wahaha092425',
  database: 'database_wahaha0924',
  charset: 'utf8mb4'
};

console.log('🔍 开始全链路调试验证...\n');

async function testDatabaseConnection() {
  console.log('📊 测试 1: 数据库连接验证');
  try {
    const connection = await mysql.createConnection(dbConfig);
    const [rows] = await connection.execute('SELECT COUNT(*) as count FROM waybill');
    await connection.end();
    
    console.log('✅ 数据库连接成功');
    console.log(`📋 运单表记录数: ${rows[0].count}`);
    return true;
  } catch (error) {
    console.error('❌ 数据库连接失败:', error.message);
    return false;
  }
}

async function testBackendAPI() {
  console.log('\n🌐 测试 2: 后端API服务验证');
  try {
    // 使用Node.js内置的http模块进行测试
    const http = require('http');
    
    const response = await new Promise((resolve, reject) => {
      const req = http.get('http://localhost:3003/api/waybills', (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => {
          try {
            resolve({
              ok: res.statusCode === 200,
              statusCode: res.statusCode,
              json: () => JSON.parse(data)
            });
          } catch (e) {
            reject(e);
          }
        });
      });
      
      req.on('error', reject);
      req.setTimeout(5000, () => {
        req.destroy();
        reject(new Error('请求超时'));
      });
    });
    
    if (response.ok) {
      const data = response.json();
      console.log('✅ 后端API服务正常');
      console.log(`📦 API返回记录数: ${data.data?.records?.length || 0}`);
      console.log('📊 API响应结构:', {
        success: data.success,
        hasData: !!data.data,
        hasRecords: !!data.data?.records,
        hasPagination: !!data.data?.pagination
      });
      return true;
    } else {
      console.error('❌ API响应异常:', response.statusCode);
      return false;
    }
  } catch (error) {
    console.error('❌ API连接失败:', error.message);
    console.log('💡 提示: 请确保后端服务已启动 (node test-simple-backend.js)');
    return false;
  }
}

async function testDatabaseDataStructure() {
  console.log('\n🔬 测试 3: 数据库数据结构验证');
  try {
    const connection = await mysql.createConnection(dbConfig);
    const [rows] = await connection.execute('SELECT * FROM waybill LIMIT 3');
    await connection.end();
    
    if (rows.length > 0) {
      console.log('✅ 数据库数据结构正常');
      console.log('📋 样本数据字段:', Object.keys(rows[0]));
      console.log('📊 第一条数据:', {
        id: rows[0].id,
        transportId: rows[0].transportId,
        deliveryOrderNo: rows[0].deliveryOrderNo,
        driverName: rows[0].driverName
      });
      return true;
    } else {
      console.error('❌ 数据库中没有数据');
      return false;
    }
  } catch (error) {
    console.error('❌ 数据结构查询失败:', error.message);
    return false;
  }
}

async function testAPIDataTransformation() {
  console.log('\n🔄 测试 4: API数据转换验证');
  try {
    // 使用Node.js内置的http模块进行测试
    const http = require('http');
    
    const response = await new Promise((resolve, reject) => {
      const req = http.get('http://localhost:3003/api/waybills', (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => {
          try {
            resolve({
              ok: res.statusCode === 200,
              json: () => JSON.parse(data)
            });
          } catch (e) {
            reject(e);
          }
        });
      });
      
      req.on('error', reject);
      req.setTimeout(5000, () => {
        req.destroy();
        reject(new Error('请求超时'));
      });
    });
    
    if (response.ok) {
      const apiData = response.json();
      
      if (apiData.success && apiData.data?.records?.length > 0) {
        const firstRecord = apiData.data.records[0];
        console.log('✅ API数据转换正常');
        console.log('📋 API记录字段:', Object.keys(firstRecord));
        console.log('📊 首条API数据:', {
          id: firstRecord.id,
          transportId: firstRecord.transportId,
          deliveryOrderNo: firstRecord.deliveryOrderNo,
          driverName: firstRecord.driverName
        });
        return true;
      } else {
        console.error('❌ API数据转换失败');
        return false;
      }
    } else {
      console.error('❌ API响应异常');
      return false;
    }
  } catch (error) {
    console.error('❌ API数据转换测试失败:', error.message);
    return false;
  }
}

async function runFullDiagnostic() {
  console.log('🚀 娃哈系统运单管理全链路调试');
  console.log('=' .repeat(50));
  
  const results = {
    database: await testDatabaseConnection(),
    api: await testBackendAPI(),
    dataStructure: await testDatabaseDataStructure(),
    dataTransformation: await testAPIDataTransformation()
  };
  
  console.log('\n📋 调试结果汇总');
  console.log('=' .repeat(50));
  
  const allPassed = Object.values(results).every(result => result === true);
  
  if (allPassed) {
    console.log('🎉 全链路测试通过！系统应该可以正常显示运单数据。');
    console.log('💡 如果前端仍显示空白，请检查：');
    console.log('   1. 前端服务是否启动 (npm run dev)');
    console.log('   2. 浏览器控制台是否有JavaScript错误');
    console.log('   3. 网络选项卡中API请求是否成功');
  } else {
    console.log('❌ 发现问题，请按以下顺序排查：');
    
    if (!results.database) {
      console.log('   1️⃣ 修复数据库连接问题');
    }
    
    if (!results.api) {
      console.log('   2️⃣ 启动后端API服务: node test-simple-backend.js');
    }
    
    if (!results.dataStructure) {
      console.log('   3️⃣ 检查数据库表结构和数据');
    }
    
    if (!results.dataTransformation) {
      console.log('   4️⃣ 检查API数据转换逻辑');
    }
  }
  
  console.log('\n🔧 手动验证步骤：');
  console.log('1. 确保数据库服务运行');
  console.log('2. 启动后端: node test-simple-backend.js');
  console.log('3. 启动前端: npm run dev');
  console.log('4. 访问 http://localhost:5173/#/waybills');
  console.log('5. 打开浏览器开发者工具查看控制台和网络请求');
  
  return allPassed;
}

// 运行诊断
runFullDiagnostic().catch(console.error);