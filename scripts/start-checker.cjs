#!/usr/bin/env node

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🔍 娃哈哈BMS启动检查器');
console.log('=' .repeat(50));

// 检查端口是否被占用的函数
function checkPort(port) {
  try {
    const result = execSync(`netstat -ano | findstr :${port}`, { encoding: 'utf8' });
    const lines = result.split('\n').filter(line => line.includes(`:${port}`) && line.includes('LISTENING'));
    
    if (lines.length > 0) {
      console.log(`⚠️  端口 ${port} 被占用:`);
      lines.forEach(line => {
        const parts = line.trim().split(/\s+/);
        const pid = parts[parts.length - 1];
        try {
          const processInfo = execSync(`tasklist /FI "PID eq ${pid}" /FO CSV /NH`, { encoding: 'utf8' });
          console.log(`   - PID ${pid}: ${processInfo.trim()}`);
        } catch (e) {
          console.log(`   - PID ${pid}: (无法获取进程信息)`);
        }
      });
      return true;
    }
  } catch (error) {
    // 端口未被占用
  }
  console.log(`✅ 端口 ${port} 可用`);
  return false;
}

// 结束占用端口的进程
function killPort(port) {
  try {
    const result = execSync(`netstat -ano | findstr :${port}`, { encoding: 'utf8' });
    const lines = result.split('\n').filter(line => line.includes(`:${port}`) && line.includes('LISTENING'));
    
    const pids = new Set();
    lines.forEach(line => {
      const parts = line.trim().split(/\s+/);
      const pid = parts[parts.length - 1];
      if (pid && !isNaN(pid)) {
        pids.add(pid);
      }
    });
    
    pids.forEach(pid => {
      try {
        execSync(`taskkill /F /PID ${pid}`, { stdio: 'inherit' });
        console.log(`🔪 已结束进程 PID ${pid}`);
      } catch (e) {
        console.log(`❌ 无法结束进程 PID ${pid}`);
      }
    });
    
    return pids.size > 0;
  } catch (error) {
    return false;
  }
}

// 检查依赖是否已安装
function checkDependencies() {
  const rootPackageJson = path.join(__dirname, '..', 'package.json');
  const serverPackageJson = path.join(__dirname, '..', 'server', 'package.json');
  const nodeModulesExists = fs.existsSync(path.join(__dirname, '..', 'node_modules'));
  const serverNodeModulesExists = fs.existsSync(path.join(__dirname, '..', 'server', 'node_modules'));
  
  console.log('\n📦 检查依赖安装情况:');
  
  if (!nodeModulesExists) {
    console.log('❌ 前端依赖未安装');
    return false;
  } else {
    console.log('✅ 前端依赖已安装');
  }
  
  if (!serverNodeModulesExists) {
    console.log('❌ 后端依赖未安装');
    return false;
  } else {
    console.log('✅ 后端依赖已安装');
  }
  
  return true;
}

// 主检查逻辑
function main() {
  const args = process.argv.slice(2);
  const command = args[0];
  
  if (command === 'check') {
    console.log('\n检查系统状态:');
    const port3000Occupied = checkPort(3000);
    const port3002Occupied = checkPort(3002);
    const depsOk = checkDependencies();
    
    if (!port3000Occupied && !port3002Occupied && depsOk) {
      console.log('\n🎉 系统状态良好，可以启动！');
      process.exit(0);
    } else {
      console.log('\n⚠️  存在问题，请处理后再次检查');
      process.exit(1);
    }
    
  } else if (command === 'kill') {
    console.log('\n🔪 清理端口占用:');
    const killed3000 = killPort(3000);
    const killed3002 = killPort(3002);
    
    if (killed3000 || killed3002) {
      console.log('\n✅ 端口清理完成');
    } else {
      console.log('\n✅ 无需清理');
    }
    
  } else if (command === 'install') {
    console.log('\n📦 安装依赖:');
    try {
      console.log('安装前端依赖...');
      execSync('npm install', { stdio: 'inherit', cwd: path.join(__dirname, '..') });
      
      console.log('安装后端依赖...');
      execSync('npm install', { stdio: 'inherit', cwd: path.join(__dirname, '..', 'server') });
      
      console.log('\n✅ 依赖安装完成');
    } catch (error) {
      console.error('\n❌ 依赖安装失败:', error.message);
      process.exit(1);
    }
    
  } else {
    console.log('\n使用方法:');
    console.log('  node scripts/start-checker.js check   - 检查系统状态');
    console.log('  node scripts/start-checker.js kill    - 清理端口占用');
    console.log('  node scripts/start-checker.js install - 安装所有依赖');
  }
}

main();