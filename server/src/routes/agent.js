
/**
 * 文件路径：server/src/routes/agent.js
 *
 * 作用：提供订单 Agent 的 HTTP 接口。
 *
 * 接口：
 * POST /api/agent/stream
 *
 * 功能：
 * 1. 接收用户问题和聊天历史
 * 2. 调用 customerAgent 执行订单查询
 * 3. 通过 SSE 返回工具调用步骤和最终回答
 * 4. 记录详细异常日志，方便开发阶段排查问题
 */

// 引入 Express，用于创建路由
import express from 'express';

// 引入 LangChain 消息类型
import { HumanMessage, AIMessage } from '@langchain/core/messages';

// 引入刚刚创建的订单 Agent
import { customerAgent } from '../agents/customer-agent.js';

// 创建 Express 路由实例
const router = express.Router();

/**
 * POST /api/agent/stream
 *
 * 请求体：
 * {
 *   message: '查一下订单 ORD-001',
 *   history: []
 * }
 */
router.post('/stream', async (req, res) => {
    try {
        // 1. 获取前端传递的问题和历史消息
        const { message, history = [] } = req.body || {};

        // 2. 校验用户问题，防止空请求
        if (typeof message !== 'string' || !message.trim()) {
            return res.status(400).json({
                success: false,
                message: '请输入有效的问题。',
            });
        }

        // 3. 校验历史消息格式
        if (!Array.isArray(history)) {
            return res.status(400).json({
                success: false,
                message: '聊天历史格式不正确。',
            });
        }

        // 4. 将前端历史记录转换成 LangChain 消息对象
        const chatHistory = history
            .filter(
                (item) =>
                    item &&
                    typeof item.content === 'string' &&
                    (item.role === 'user' || item.role === 'assistant')
            )
            .map((item) => {
                if (item.role === 'user') {
                    return new HumanMessage(item.content);
                }

                return new AIMessage(item.content);
            });

        // 5. 设置 SSE 响应头
        res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Connection', 'keep-alive');

        // 6. 发送 SSE 数据的统一方法
        const sendEvent = (data) => {
            res.write(`data: ${JSON.stringify(data)}\n\n`);
        };

        // 7. 调用订单 Agent
        // invoke 会等待 Agent 完成工具调用和最终回答
        const result = await customerAgent.invoke({
            input: message.trim(),
            chat_history: chatHistory,
        });

        // 8. 返回 Agent 的中间工具调用步骤
        const steps = result.intermediateSteps || [];

        for (const step of steps) {
            sendEvent({
                type: 'step',
                tool: step.action?.tool || 'unknown',
                toolInput: step.action?.toolInput || {},
                observation: step.observation,
            });
        }

        // 9. 返回 Agent 最终生成的回答
        sendEvent({
            type: 'answer',
            content: result.output || '暂时无法生成回答，请稍后再试。',
        });

        // 10. 通知前端本次请求结束
        sendEvent({
            type: 'done',
        });

        // 结束 SSE 响应
        res.end();

    } catch (error) {
        // 11. 输出详细错误日志
        // 这里只在后端记录详细异常，不向前端暴露内部信息
        console.error('\n========== 订单 Agent 执行异常 ==========');

        console.error('发生时间：', new Date().toLocaleString());

        console.error('请求接口：', req.method, req.originalUrl);

        console.error('错误类型：', error?.name || 'UnknownError');

        console.error('错误信息：', error?.message || error);

        // 输出完整调用堆栈，方便定位具体出错文件和代码行
        if (error?.stack) {
            console.error('错误堆栈：\n', error.stack);
        }

        // 如果存在底层异常，也一并输出
        if (error?.cause) {
            console.error('底层异常：', error.cause);
        }

        console.error('========== 异常日志结束 ==========\n');

        // 12. 如果 SSE 响应头尚未发送，返回普通 JSON 错误
        if (!res.headersSent) {
            return res.status(500).json({
                success: false,
                message: '订单查询服务暂时不可用。',
            });
        }

        // 13. 如果已经进入 SSE 模式，发送错误事件
        if (!res.writableEnded) {
            res.write(
                `data: ${JSON.stringify({
                    type: 'error',
                    message: '订单查询失败，请稍后重试。',
                })}\n\n`
            );

            // 结束 SSE 响应
            res.end();
        }
    }
});

// 导出路由，供 Express 入口注册
export default router;
