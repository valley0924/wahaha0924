// 适配 ES 模块 + Tree 编辑器的 MySQL 本地连接测试代码
import mysql from 'mysql2/promise'; // ES模块标准导入（适配package.json "type": "module"）
import fs from 'fs/promises'; // 用于读取SQL文件
import path from 'path'; // 用于处理文件路径

// ========== 本地 MySQL 配置（已按你的信息修改） ==========
export const DB_CONFIG = {
  host: 'localhost',        // 本地MySQL固定值，不用改
  port: 3306,               // MySQL默认端口，确认没改就不用动
  user: 'root',             // 用root账号（你刚设置密码的账号）
  password: 'wahaha092425', // 你指定的root新密码，原样填
  database: 'database_wahaha0924', // 你刚创建的数据库名
  connectTimeout: 10000,    // 连接超时10秒，避免卡死
  charset: 'utf8mb4',       // 解决中文乱码，不用改
  namedPlaceholders: true   // 兼容扩展，不影响基础连接
};

/**
 * 测试MySQL连接核心函数
 * Tree编辑器中异步函数可直接执行，无需额外包装
 */
async function testMysqlConnection() {
  let connection; // 声明连接变量，用于finally关闭
  try {
    // 1. 尝试创建数据库连接
    connection = await mysql.createConnection(DB_CONFIG);
    console.log('✅ MySQL 本地连接成功！（Tree 环境）');

    // 2. 执行基础查询，验证连接可用性
    const [rows] = await connection.execute('SELECT 1 as test_result;');
    console.log('✅ 基础查询测试结果：', rows);

  } catch (error) {
    // 分类提示错误，方便快速排查
    console.error('\n❌ 连接失败！原因：');
    switch (error.code) {
      case 'ER_ACCESS_DENIED_ERROR':
        console.error(`→ 账号/密码错误（当前账号：${DB_CONFIG.user}，密码：${DB_CONFIG.password}）`);
        console.error('  解决：核对root密码是不是「娃哈哈092425」，注意中文/数字有没有输错');
        break;
      case 'ER_BAD_DB_ERROR':
        console.error(`→ 数据库 ${DB_CONFIG.database} 不存在`);
        console.error('  解决：打开MySQL命令行，执行：CREATE DATABASE database_wahaha0924;');
        break;
      case 'ETIMEDOUT':
        console.error('→ 连接超时：本地MySQL服务器没响应');
        console.error('  解决：按Win+R输入services.msc，检查MySQL服务是不是「正在运行」');
        break;
      case 'ECONNREFUSED':
        console.error(`→ 连接被拒绝：MySQL服务没启动或端口错（当前端口：${DB_CONFIG.port}）`);
        console.error('  解决1：启动MySQL服务；解决2：如果改过端口，把DB_CONFIG.port改成对应数字');
        break;
      case 'MODULE_NOT_FOUND':
        console.error('→ 缺少mysql2依赖');
        console.error('  解决：在Trae终端执行 npm install mysql2 安装依赖');
        break;
      default:
        console.error(`→ 其他错误：${error.message}`);
        console.error('  错误码参考：', error.code);
    }
  } finally {
    // 3. 无论成功/失败，都关闭连接释放资源
    if (connection) {
      await connection.end();
      console.log('\n🔌 MySQL连接已关闭');
    }
  }
}

/**
 * 执行SQL文件函数
 * @param {string} filePath - SQL文件路径
 */
async function executeSqlFile(filePath) {
  let connection;
  try {
    // 1. 先连接到MySQL服务器（不指定数据库）
    const serverConnection = await mysql.createConnection({
      ...DB_CONFIG,
      database: null
    });
    
    // 2. 创建数据库（如果不存在）
    const createDbSql = `CREATE DATABASE IF NOT EXISTS ${DB_CONFIG.database} CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci`;
    await serverConnection.execute(createDbSql);
    console.log(`✅ 数据库 ${DB_CONFIG.database} 已准备就绪`);
    await serverConnection.end();
    
    // 3. 连接到指定的数据库
    connection = await mysql.createConnection(DB_CONFIG);
    console.log('✅ MySQL 本地连接成功！');

    // 4. 读取SQL文件内容
    const sqlContent = await fs.readFile(filePath, 'utf8');
    console.log('✅ SQL文件读取成功，开始执行...');

    // 5. 分割SQL语句（按分号分割，并处理注释）
    const sqlStatements = sqlContent
      .split(';')
      .map(statement => {
        // 去掉语句中的注释行
        return statement
          .split('\n')
          .filter(line => !line.trim().startsWith('--'))
          .join('\n')
          .trim();
      })
      .filter(statement => {
        const trimmed = statement.trim();
        // 过滤掉空语句和USE语句（因为我们已经直接连接到数据库了）
        return trimmed.length > 0 && !trimmed.toUpperCase().startsWith('USE ');
      });

    // 6. 逐行执行SQL语句
    for (let i = 0; i < sqlStatements.length; i++) {
      const statement = sqlStatements[i];
      try {
        await connection.execute(statement);
        console.log(`✅ 执行成功 (${i + 1}/${sqlStatements.length}): ${statement.substring(0, 50)}...`);
      } catch (error) {
        console.error(`❌ 执行失败 (${i + 1}/${sqlStatements.length}):`);
        console.error(`   SQL: ${statement}`);
        console.error(`   错误: ${error.message}`);
      }
    }

    console.log('\n🎉 所有SQL语句执行完成！');

  } catch (error) {
    console.error('❌ 执行SQL文件失败：', error.message);
  } finally {
    if (connection) {
      await connection.end();
      console.log('🔌 MySQL连接已关闭');
    }
  }
}

// 根据命令行参数决定执行哪个函数
const args = process.argv.slice(2);
if (args[0] === '--execute-sql') {
  const sqlFilePath = args[1] || path.join(process.cwd(), 'waybill_table.sql');
  executeSqlFile(sqlFilePath);
} else {
  // 默认执行连接测试
  testMysqlConnection();
}