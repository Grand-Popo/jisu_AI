
/**
 * 文件路径：server/src/index.js
 *
 * 作用：Express 服务入口，负责初始化服务和注册 API 路由。
 */

import express from 'express';
import cors from 'cors';
import 'dotenv/config';

// 导入基础对话路由
import chatRouter from './routes/chat.js';

// 引入第二章订单 Agent 路由
import agentRouter from './routes/agent.js';

// 1. 创建 Express 应用
const app = express();

// 2. 获取服务端口
const PORT = process.env.PORT || 3000;

// 3. 配置跨域中间件
// 允许前端 Vue 开发服务器访问后端接口
app.use(cors());

// 4. 配置 JSON 请求体解析中间件
// 让后端能够读取 req.body
app.use(express.json());

// 5. 注册基础对话路由
// 完整接口：POST /api/chat/stream
app.use('/api/chat', chatRouter);

// 注册第二章订单 Agent 路由
app.use('/api/agent', agentRouter);

// 6. 启动 Express 服务
app.listen(PORT, () => {
    console.log(`server running on http://localhost:${PORT}`);
});
