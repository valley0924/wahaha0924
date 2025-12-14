#!/usr/bin/env node

const { execSync } = require('child_process');
const path = require('path');

console.log('🚀 娃哈哈BMS快速启动器');
console.log('=' .repeat(50));

function quickStart() {
  try {
    // 检查系统状态
    console.log('🔍 检查系统状态...');
    const checkResult = execSync('node scripts/start-checker.cjs check', { 
      encoding: 'utf8', 
      cwd: process.cwd() 
    });
    
    console.log(checkResult);
    
    // 启动服务
    console.log('\n🚀 启动前后端服务...');
    console.log('前端: http://localhost:3000');
    console.log('后端: http://localhost:3002');
    console.log('按 Ctrl+C 停止所有服务');
    console.log('=' .repeat(50));
    
    // 使用 concurrently 启动前后端
    execSync('npm run dev:all', { 
      stdio: 'inherit', 
      cwd: process.cwd(),
      stdio: ['inherit', 'inherit', 'pipe']
    });
    
  } catch (error) {
    console.error('\n❌ 启动过程中出现错误:');
    
    if (error.stdout) {
      const output = error.stdout.toString();
      if (output.includes('端口') && output.includes('占用')) {
        console.log('💡 检测到端口占用，尝试自动清理...');
        try {
          execSync('node scripts/start-checker.cjs kill', { stdio: 'inherit' });
          console.log('✅ 端口清理完成，请重新运行 quick-start.cjs');
        } catch (killError) {
          console.log('❌ 自动清理失败，请手动结束占用端口的程序');
        }
      } else if (output.includes('依赖未安装')) {
        console.log('💡 检测到依赖未安装，正在自动安装...');
        try {
          execSync('node scripts/start-checker.cjs install', { stdio: 'inherit' });
          console.log('✅ 依赖安装完成，请重新运行 quick-start.cjs');
        } catch (installError) {
          console.log('❌ 依赖安装失败，请检查网络连接');
        }
      }
    }
    
    console.log('\n🔧 手动解决方案:');
    console.log('1. 检查端口: node scripts/start-checker.cjs check');
    console.log('2. 清理端口: node scripts/start-checker.cjs kill');
    console.log('3. 安装依赖: node scripts/start-checker.cjs install');
    console.log('4. 启动服务: npm run dev:all');
    
    process.exit(1);
  }
}

// 处理 Ctrl+C 信号
process.on('SIGINT', () => {
  console.log('\n\n👋 正在停止服务...');
  try {
    // 尝试清理可能的子进程
    if (process.platform === 'win32') {
      execSync('taskkill /F /IM node.exe', { stdio: 'ignore' });
    }
  } catch (e) {
    // 忽略错误
  }
  process.exit(0);
});

quickStart();