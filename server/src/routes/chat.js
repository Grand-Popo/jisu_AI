
/**
 * 文件路径：server/src/routes/chat.js
 *
 * 作用：提供基础 AI 对话接口，通过 SSE 向前端流式推送回答。
 */

import express from 'express';

// 导入 LangChain 消息类型，用于转换历史对话
import {
    HumanMessage,
    AIMessage,
} from '@langchain/core/messages';

// 导入已经创建好的基础对话 Chain
import { basicChatChain } from '../chains/basic-chat.js';

const router = express.Router();

/**
 * POST /api/chat/stream
 *
 * 请求体格式：
 * {
 *   "message": "你好",
 *   "history": [
 *     { "role": "user", "content": "之前的问题" },
 *     { "role": "assistant", "content": "之前的回答" }
 *   ]
 * }
 */
router.post('/stream', async (req, res) => {
    try {
        // 1. 获取前端传来的问题和历史消息
        const { message, history = [] } = req.body;

        // 2. 基础参数校验，避免无效请求
        if (typeof message !== 'string' || !message.trim()) {
            return res.status(400).json({
                error: 'message 不能为空',
            });
        }

        if (!Array.isArray(history)) {
            return res.status(400).json({
                error: 'history 必须是数组',
            });
        }

        // 3. 将历史记录转换为 LangChain 消息对象
        const chatHistory = history.map((item) => {
            if (item.role === 'user') {
                return new HumanMessage(item.content);
            }

            if (item.role === 'assistant') {
                return new AIMessage(item.content);
            }

            // 忽略不支持的角色
            return null;
        }).filter(Boolean);

        // 4. 设置 SSE 响应头
        res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Connection', 'keep-alive');

        // 5. 调用 Chain 的 stream 方法，逐段获取模型回答
        const stream = await basicChatChain.stream({
            current_time: new Date().toLocaleString('zh-CN'),
            chat_history: chatHistory,
            user_input: message.trim(),
        });

        // 6. 将每一段文本通过 SSE 推送给前端
        for await (const chunk of stream) {
            // 如果客户端已经断开连接，就停止推送
            if (res.destroyed) {
                break;
            }

            res.write(`data: ${JSON.stringify({ content: chunk })}\n\n`);
        }

        // 7. 正常结束 SSE 响应
        if (!res.destroyed) {
            res.write('data: [DONE]\n\n');
            res.end();
        }
    } catch (error) {
        // 记录服务端错误，方便排查问题
        console.error('基础对话接口异常：', error);

        // 如果 SSE 响应头尚未发送，可以返回标准 HTTP 错误
        if (!res.headersSent) {
            return res.status(500).json({
                error: 'AI 对话服务暂时不可用',
            });
        }

        // 如果已经进入 SSE 模式，则通过 SSE 发送错误事件
        if (!res.destroyed) {
            res.write(`event: error\ndata: ${JSON.stringify({
                error: 'AI 对话生成失败',
            })}\n\n`);

            res.end();
        }
    }
});

export default router;
