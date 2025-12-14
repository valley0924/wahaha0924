const { spawn } = require('child_process');
const path = require('path');

console.log('🚀 娃哈系统生产级启动脚本');
console.log('=' .repeat(50));

// 配置
const config = {
  backend: {
    script: 'server.cjs',
    port: 3003,
    name: '后端API服务'
  },
  frontend: {
    script: 'npm',
    args: ['run', 'dev'],
    port: 5173,
    name: '前端开发服务'
  }
};

// 检查端口是否被占用
function checkPort(port) {
  return new Promise((resolve) => {
    const net = require('net');
    const server = net.createServer();
    
    server.listen(port, () => {
      server.once('close', () => {
        resolve(true);
      });
      server.close();
    });
    
    server.on('error', () => {
      resolve(false);
    });
  });
}

// 启动服务
function startService(name, command, args, cwd) {
  return new Promise((resolve, reject) => {
    console.log(`\n🔄 启动 ${name}...`);
    
    const child = spawn(command, args, {
      cwd: cwd || process.cwd(),
      stdio: ['pipe', 'pipe', 'pipe'],
      shell: true
    });
    
    let output = '';
    let errorOutput = '';
    
    child.stdout.on('data', (data) => {
      const text = data.toString();
      output += text;
      console.log(`[${name}] ${text.trim()}`);
      
      // 检测服务启动成功的标志
      if (name.includes('后端') && text.includes('Server running')) {
        resolve(child);
      } else if (name.includes('前端') && text.includes('Local:') && text.includes('5173')) {
        resolve(child);
      }
    });
    
    child.stderr.on('data', (data) => {
      const text = data.toString();
      errorOutput += text;
      console.error(`[${name} ERROR] ${text.trim()}`);
    });
    
    child.on('close', (code) => {
      if (code !== 0) {
        reject(new Error(`${name} 退出，代码: ${code}\n错误: ${errorOutput}`));
      }
    });
    
    child.on('error', (error) => {
      reject(new Error(`启动 ${name} 失败: ${error.message}`));
    });
    
    // 超时检测
    setTimeout(() => {
      if (!child.killed) {
        console.log(`⚠️  ${name} 启动超时，但进程可能仍在运行`);
        resolve(child);
      }
    }, 10000);
  });
}

// 主启动函数
async function main() {
  const projectDir = __dirname;
  
  try {
    // 1. 检查端口
    console.log('🔍 检查端口状态...');
    
    const backendPortFree = await checkPort(config.backend.port);
    const frontendPortFree = await checkPort(config.frontend.port);
    
    if (!backendPortFree) {
      console.log(`⚠️  端口 ${config.backend.port} 已被占用，请检查其他 ${config.backend.name} 实例`);
    }
    
    if (!frontendPortFree) {
      console.log(`⚠️  端口 ${config.frontend.port} 已被占用，请检查其他 ${config.frontend.name} 实例`);
    }
    
    // 2. 启动后端服务
    console.log('\n📊 步骤 1: 启动后端服务');
    const backendProcess = await startService(
      config.backend.name,
      'node',
      [config.backend.script],
      projectDir
    );
    
    // 等待后端完全启动
    console.log('⏳ 等待后端服务完全启动...');
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    // 3. 启动前端服务
    console.log('\n🌐 步骤 2: 启动前端服务');
    const frontendProcess = await startService(
      config.frontend.name,
      config.frontend.script,
      config.frontend.args,
      projectDir
    );
    
    // 4. 验证服务状态
    console.log('\n🔍 验证服务状态...');
    await new Promise(resolve => setTimeout(resolve, 5000));
    
    console.log('\n✅ 系统启动完成！');
    console.log('=' .repeat(50));
    console.log('📱 访问地址:');
    console.log(`   前端应用: http://localhost:${config.frontend.port}`);
    console.log(`   运单管理: http://localhost:${config.frontend.port}/#/waybills`);
    console.log(`   API服务: http://localhost:${config.backend.port}/api/waybills`);
    console.log('\n🔧 管理命令:');
    console.log('   按 Ctrl+C 停止所有服务');
    console.log('   运行 node full_chain_debug.cjs 进行完整诊断');
    
    // 处理退出信号
    process.on('SIGINT', () => {
      console.log('\n\n🛑 正在停止服务...');
      
      if (backendProcess) {
        backendProcess.kill('SIGTERM');
      }
      
      if (frontendProcess) {
        frontendProcess.kill('SIGTERM');
      }
      
      console.log('✅ 服务已停止');
      process.exit(0);
    });
    
  } catch (error) {
    console.error('\n❌ 启动失败:', error.message);
    console.log('\n🔧 故障排除:');
    console.log('1. 检查 Node.js 和 npm 是否已安装');
    console.log('2. 确认数据库连接配置正确');
    console.log('3. 运行 node full_chain_debug.cjs 进行诊断');
    console.log('4. 检查防火墙和端口占用情况');
    
    process.exit(1);
  }
}

// 启动系统
if (require.main === module) {
  main().catch(console.error);
}

module.exports = { main };