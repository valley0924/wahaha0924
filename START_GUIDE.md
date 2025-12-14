# 娃哈哈BMS启动指南

## 🚀 快速启动

### 方法一：一键启动（推荐）
```bash
npm run quick-start
```
这个命令会自动检查系统状态，处理端口冲突，然后启动前后端服务。

### 方法二：手动启动
```bash
# 1. 检查系统状态
npm run status

# 2. 如果端口被占用，清理端口
npm run kill-ports

# 3. 启动前后端服务
npm run dev:all
```

## 📦 可用命令

| 命令 | 说明 |
|------|------|
| `npm run dev` | 只启动前端 (http://localhost:3000) |
| `npm run server` | 启动后端 (http://localhost:3002) |
| `npm run server:dev` | 启动后端开发模式（nodemon） |
| `npm run dev:all` | 同时启动前后端 |
| `npm run dev:all:hot` | 启动前后端开发模式（热重载） |
| `npm run quick-start` | 一键启动（自动处理问题） |
| `npm run status` | 检查系统状态和端口占用 |
| `npm run kill-ports` | 清理占用的端口 |
| `npm run install:all` | 安装前后端所有依赖 |
| `npm run setup` | 完整环境设置（安装依赖+清理端口） |

## 🔧 故障排除

### 端口占用问题
如果遇到端口占用错误：
```bash
# 检查哪些端口被占用
npm run status

# 清理占用的端口
npm run kill-ports

# 重新启动
npm run quick-start
```

### 依赖问题
如果遇到依赖错误：
```bash
# 重新安装所有依赖
npm run install:all

# 或者完整环境设置
npm run setup
```

### 手动检查端口
```bash
# 检查特定端口
netstat -ano | findstr :3000
netstat -ano | findstr :3002

# 结束占用端口的进程
taskkill /F /PID <进程ID>
```

## 🌐 访问地址

启动成功后：
- **前端界面**: http://localhost:3000
- **后端API**: http://localhost:3002
- **健康检查**: http://localhost:3002/api/health

## 📁 项目结构

```
wahaha0924/
├── package.json              # 前端配置
├── server/
│   ├── package.json          # 后端配置
│   └── index.js              # 后端入口
├── scripts/
│   └── start-checker.cjs     # 启动检查脚本
├── quick-start.cjs           # 快速启动脚本
└── src/                      # 前端源码
```

## 💡 使用提示

1. **首次使用**: 建议运行 `npm run setup` 进行完整环境设置
2. **日常开发**: 使用 `npm run quick-start` 一键启动
3. **开发调试**: 使用 `npm run dev:all:hot` 获得热重载功能
4. **遇到问题**: 运行 `npm run status` 检查系统状态

## ⚙️ 配置说明

- **前端端口**: 3000 (可通过 VITE_PORT 环境变量修改)
- **后端端口**: 3002 (可通过 PORT 环境变量修改)
- **数据库**: MySQL (配置在 server/index.js 中)

## 🔍 启动日志示例

正常启动时应该看到：

```
🔍 娃哈哈BMS启动检查器
==================================================
✅ 端口 3000 可用
✅ 端口 3002 可用
✅ 前端依赖已安装
✅ 后端依赖已安装
🎉 系统状态良好，可以启动！

🚀 启动前后端服务...
前端: http://localhost:3000
后端: http://localhost:3002

[BACKEND] ✅===================================================
[BACKEND] 🚀 后端服务器启动成功！
[BACKEND]    主机: http://localhost:3002
[FRONTEND]   VITE v6.2.0  ready in 324 ms
[FRONTEND]   ➜  Local:   http://localhost:3000/
```