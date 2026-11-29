
/**
 * 文件路径：server/src/index.js
 *
 * 作用：
 * 1. 初始化 Express 服务
 * 2. 注册 API 路由
 * 3. 监听服务退出信号
 * 4. 优雅关闭 HTTP 服务和 PostgreSQL 连接池
 */

import express from 'express';
import cors from 'cors';
import 'dotenv/config';

// 导入基础对话路由
import chatRouter from './routes/chat.js';

// 导入订单 Agent 路由
import agentRouter from './routes/agent.js';

// 导入 RAG 知识库问答路由
import ragRouter from './routes/rag.js';

// 导入向量入库连接池关闭方法
import { closeVectorStore } from './db/vector-store.js';

// 导入向量检索连接池关闭方法
import { closeVectorSearch } from './db/vector-search.js';

// 1. 创建 Express 应用
const app = express();

// 2. 获取服务端口
const PORT = process.env.PORT || 3000;

// 3. 配置跨域中间件
// 生产环境应将 cors 配置为明确的前端域名白名单
app.use(cors());

// 4. 配置 JSON 请求体解析中间件
// 限制请求体大小，降低超大请求带来的资源消耗
app.use(express.json({ limit: '1mb' }));

// 5. 注册基础对话路由
app.use('/api/chat', chatRouter);

// 6. 注册订单 Agent 路由
app.use('/api/agent', agentRouter);

// 7. 注册 RAG 知识库问答路由
app.use('/api/rag', ragRouter);

// 8. 启动 HTTP 服务，并保存 Server 实例
const server = app.listen(PORT, () => {
    console.log(`server running on http://localhost:${PORT}`);
});

// 防止重复执行关闭流程
let isShuttingDown = false;

/**
 * 优雅关闭服务
 * 先关闭 HTTP 服务，再关闭数据库连接池
 */
async function gracefulShutdown(signal) {
    if (isShuttingDown) {
        return;
    }

    isShuttingDown = true;

    console.log(`\n收到 ${signal} 信号，开始关闭服务...`);

    // 先停止接收新的 HTTP 请求
    server.close(async (serverError) => {
        if (serverError) {
            console.error('HTTP 服务关闭失败：', serverError.message);
        }

        // 分别关闭两个数据库连接池
        const results = await Promise.allSettled([
            closeVectorStore(),
            closeVectorSearch(),
        ]);

        // 检查连接池关闭结果
        results.forEach((result, index) => {
            const poolName = index === 0 ? '向量入库连接池' : '向量检索连接池';

            if (result.status === 'rejected') {
                console.error(`${poolName}关闭失败：`, result.reason);
            } else {
                console.log(`${poolName}已关闭`);
            }
        });

        console.log('服务关闭流程完成');
        process.exit(serverError ? 1 : 0);
    });
}

// 监听 Ctrl+C 和系统终止信号
process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
