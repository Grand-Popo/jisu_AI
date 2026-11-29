
/**
 * 文件路径：server/src/routes/agent.js
 *
 * 作用：提供订单 Agent 和 LangGraph 智能中枢接口。
 *
 * 接口：
 * POST /api/agent/stream
 *   原订单 Agent 接口
 *
 * POST /api/agent/hub/stream
 *   LangGraph 智能中枢接口
 */

import express from 'express';
import { HumanMessage, AIMessage } from '@langchain/core/messages';

// 原有订单 Agent
import { customerAgent } from '../agents/customer-agent.js';

// LangGraph 智能中枢
import { customerGraphApp } from '../graphs/customer-graph.js';

const router = express.Router();

/**
 * 将前端历史消息转换为 LangChain 消息对象
 */
function convertHistory(history) {
    return history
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
}

/**
 * 统一设置 SSE 响应头
 */
function setSSEHeaders(res) {
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
}

/**
 * 判断客户端连接是否仍然可写
 *
 * 客户端关闭连接后，不再向该连接发送数据。
 */
function isResponseWritable(res) {
    return !res.destroyed && !res.writableEnded;
}

/**
 * 统一发送 SSE 数据
 *
 * 返回 false 表示连接已经不可写。
 */
function sendEvent(res, data) {
    if (!isResponseWritable(res)) {
        return false;
    }

    res.write(`data: ${JSON.stringify(data)}\n\n`);

    return true;
}

/**
 * 统一记录异常日志
 */
function logRouteError(title, req, error) {
    console.error(`\n========== ${title} ==========`);

    console.error('发生时间：', new Date().toLocaleString());
    console.error('请求接口：', req.method, req.originalUrl);
    console.error('错误类型：', error?.name || 'UnknownError');
    console.error('错误信息：', error?.message || error);

    if (error?.stack) {
        console.error('错误堆栈：\n', error.stack);
    }

    if (error?.cause) {
        console.error('底层异常：', error.cause);
    }

    console.error('========== 异常日志结束 ==========\n');
}

/**
 * 校验请求参数
 */
function validateRequest(req, res) {
    const { message, history = [] } = req.body || {};

    // 校验用户问题
    if (
        typeof message !== 'string' ||
        !message.trim() ||
        message.length > 1000
    ) {
        res.status(400).json({
            success: false,
            message: '请输入有效的问题，且问题长度不能超过1000个字符。',
        });

        return null;
    }

    // 校验历史消息格式
    if (!Array.isArray(history)) {
        res.status(400).json({
            success: false,
            message: '聊天历史格式不正确。',
        });

        return null;
    }

    // 限制历史消息数量
    if (history.length > 50) {
        res.status(400).json({
            success: false,
            message: '聊天历史过长，请开启新的对话。',
        });

        return null;
    }

    // 限制单条历史消息长度，避免超长内容增加模型调用成本
    const hasOversizedMessage = history.some(
        (item) =>
            item &&
            typeof item.content === 'string' &&
            item.content.length > 4000
    );

    if (hasOversizedMessage) {
        res.status(400).json({
            success: false,
            message: '历史消息内容过长，请开启新的对话。',
        });

        return null;
    }

    return {
        message: message.trim(),
        chatHistory: convertHistory(history),
    };
}

/**
 * 统一处理 SSE 接口异常
 */
function handleRouteError(title, req, res, error, userMessage) {
    logRouteError(title, req, error);

    // 客户端已经断开时，不再尝试发送错误信息
    if (!isResponseWritable(res)) {
        return;
    }

    // 尚未发送 SSE 响应头，可以返回普通 JSON 错误
    if (!res.headersSent) {
        res.status(500).json({
            success: false,
            message: userMessage,
        });

        return;
    }

    // 已经进入 SSE 模式，返回 SSE 错误事件
    sendEvent(res, {
        type: 'error',
        message: userMessage,
    });

    res.end();
}

/**
 * 接口一：原有订单 Agent
 *
 * POST /api/agent/stream
 */
router.post('/stream', async (req, res) => {
    try {
        const params = validateRequest(req, res);

        if (!params) return;

        const { message, chatHistory } = params;

        setSSEHeaders(res);

        // 调用原有订单 Agent
        const result = await customerAgent.invoke({
            input: message,
            chat_history: chatHistory,
        });

        // 客户端可能在 Agent 执行期间断开
        if (!isResponseWritable(res)) return;

        // 返回工具调用步骤
        const steps = result.intermediateSteps || [];

        for (const step of steps) {
            // 发现连接关闭后，停止发送剩余步骤
            if (!sendEvent(res, {
                type: 'step',
                tool: step.action?.tool || 'unknown',
                toolInput: step.action?.toolInput || {},
                observation: step.observation,
            })) {
                return;
            }
        }

        // 返回最终回答
        sendEvent(res, {
            type: 'answer',
            content: result.output || '暂时无法生成回答，请稍后再试。',
        });

        sendEvent(res, { type: 'done' });

        if (isResponseWritable(res)) {
            res.end();
        }
    } catch (error) {
        handleRouteError(
            '订单 Agent 执行异常',
            req,
            res,
            error,
            '订单查询服务暂时不可用。'
        );
    }
});

/**
 * 接口二：LangGraph 智能中枢
 *
 * POST /api/agent/hub/stream
 */
router.post('/hub/stream', async (req, res) => {
    try {
        const params = validateRequest(req, res);

        if (!params) return;

        const { message, chatHistory } = params;

        setSSEHeaders(res);

        // 调用 LangGraph 编译后的状态图
        const result = await customerGraphApp.invoke({
            message,
            history: chatHistory,
        });

        // 客户端可能在状态图执行期间断开
        if (!isResponseWritable(res)) return;

        // 返回识别出的意图
        sendEvent(res, {
            type: 'intent',
            intent: result.intent,
        });

        // 返回最终回答
        sendEvent(res, {
            type: 'answer',
            content: result.answer || '暂时无法生成回答，请稍后再试。',
        });

        // 通知前端本次请求完成
        sendEvent(res, {
            type: 'done',
        });

        if (isResponseWritable(res)) {
            res.end();
        }
    } catch (error) {
        handleRouteError(
            'LangGraph 智能中枢执行异常',
            req,
            res,
            error,
            '智能中枢服务暂时不可用。'
        );
    }
});

export default router;
