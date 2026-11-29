
/**
 * 文件路径：client/src/composables/useChat.js
 *
 * 作用：
 * 1. 统一管理四种 AI 聊天模式
 * 2. 基础对话：调用基础 Chain SSE 接口
 * 3. 订单查询：调用订单 Agent SSE 接口
 * 4. 知识库：调用 RAG JSON 接口
 * 5. 智能中枢：调用 LangGraph SSE 接口
 * 6. 使用 Vue ref 管理聊天状态
 */

import { ref } from 'vue';

// 后端接口基础地址
const API_BASE_URL = 'http://localhost:3000/api';

// 各模式对应的后端接口
const API_URLS = {
    basic: `${API_BASE_URL}/chat/stream`,
    order: `${API_BASE_URL}/agent/stream`,
    rag: `${API_BASE_URL}/rag/ask`,
    hub: `${API_BASE_URL}/agent/hub/stream`,
};

// 订单 Agent 允许展示的真实业务工具
const TOOL_NAMES = {
    getOrderInfo: '订单详情查询',
    getLogistics: '物流信息查询',
    getUserOrders: '用户订单查询',
};

// 智能中枢意图名称映射
const INTENT_NAMES = {
    basic: '基础对话',
    order: '订单查询',
    rag: '知识库问答',
};

export function useChat() {
    // 聊天消息列表
    const messages = ref([]);

    // 是否正在等待 AI 回复
    const loading = ref(false);

    // 错误信息
    const error = ref('');

    /**
     * 向后端发送 JSON 请求
     *
     * @param {string} url 接口地址
     * @param {object} body 请求数据
     */
    /**
 * 向后端发送 JSON 请求
 *
 * @param {string} url 接口地址
 * @param {object} body 请求数据
 * @param {AbortSignal} signal 请求取消信号
 */
    async function postJson(url, body, signal) {
        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json',
            },
            body: JSON.stringify(body),
            signal, // 支持主动取消请求
        });

        if (!response.ok) {
            const errorText = await response.text();

            throw new Error(
                `请求失败，HTTP ${response.status}：${errorText}`
            );
        }

        return response.json();
    }
    /**
     * 处理单个 SSE 事件
     *
     * @param {string} event SSE 事件文本
     * @param {number} assistantIndex AI 消息位置
     * @param {string} mode 当前模式
     * @returns {boolean} 是否已经收到完成事件
     */
    function processSSEEvent(event, assistantIndex, mode) {
        const lines = event.split(/\r?\n/);

        // 读取 SSE event 字段
        const eventTypeLine = lines.find(
            line => line.startsWith('event:')
        );

        const eventType = eventTypeLine
            ? eventTypeLine.slice(6).trim()
            : '';

        // 读取 SSE data 字段
        const dataLines = lines
            .filter(line => line.startsWith('data:'))
            .map(line => line.slice(5).replace(/^ /, ''));

        if (dataLines.length === 0) {
            return false;
        }

        const data = dataLines.join('\n').trim();

        // 基础对话的结束标记
        if (data === '[DONE]') {
            return true;
        }

        let parsed;

        try {
            parsed = JSON.parse(data);
        } catch (parseError) {
            // SSE 数据格式错误时直接抛出异常，避免误判为成功
            console.error('SSE 数据解析失败：', parseError);
            throw new Error('服务器返回的数据格式不正确，请稍后重试。');
        }

        // 统一处理后端错误事件
        if (eventType === 'error' || parsed.type === 'error') {
            throw new Error(
                parsed.error ||
                parsed.message ||
                'AI 服务执行失败'
            );
        }

        // ==============================
        // 基础对话 SSE
        // ==============================
        if (mode === 'basic') {
            messages.value[assistantIndex].content +=
                parsed.content || '';

            return false;
        }

        // ==============================
        // 订单 Agent SSE
        // ==============================
        if (mode === 'order') {
            switch (parsed.type) {
                case 'step': {
                    // 只展示已知业务工具
                    const toolName = TOOL_NAMES[parsed.tool];

                    // 过滤未知工具和内部异常步骤
                    if (!toolName) {
                        console.warn(
                            '已过滤非业务工具步骤：',
                            parsed.tool
                        );
                        break;
                    }

                    messages.value[assistantIndex].content +=
                        `正在执行：${toolName}\n`;

                    break;
                }

                case 'answer': {
                    messages.value[assistantIndex].content +=
                        parsed.content || '';

                    break;
                }

                case 'done': {
                    return true;
                }

                default: {
                    console.warn(
                        '未知订单 Agent SSE 事件：',
                        parsed
                    );
                }
            }
        }

        // ==============================
        // LangGraph 智能中枢 SSE
        // ==============================
        if (mode === 'hub') {
            switch (parsed.type) {
                case 'intent': {
                    // 将后端识别的意图转换为中文
                    const intentName =
                        INTENT_NAMES[parsed.intent];

                    if (intentName) {
                        messages.value[assistantIndex].content +=
                            `已识别需求：${intentName}\n\n`;
                    }

                    break;
                }

                case 'answer': {
                    // 追加 LangGraph 最终回答
                    messages.value[assistantIndex].content +=
                        parsed.content || '';

                    break;
                }

                case 'done': {
                    // 本次智能中枢请求结束
                    return true;
                }

                default: {
                    console.warn(
                        '未知智能中枢 SSE 事件：',
                        parsed
                    );
                }
            }
        }

        return false;
    }

    /**
     * 读取 SSE 响应
     *
     * 兼容：
     * 1. 基础对话
     * 2. 订单 Agent
     * 3. LangGraph 智能中枢
     *
     * @param {Response} response fetch 返回的响应对象
     * @param {number} assistantIndex AI 消息位置
     * @param {string} mode 当前模式
     */
    async function readSSE(response, assistantIndex, mode) {
        if (!response.body) {
            throw new Error('当前浏览器不支持读取流式响应');
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder('utf-8');

        let buffer = '';
        let finished = false;

        try {
            while (!finished) {
                const { value, done } = await reader.read();

                if (done) {
                    break;
                }

                // 解码当前数据块
                buffer += decoder.decode(value, {
                    stream: true,
                });

                // SSE 事件使用空行分隔
                const events = buffer.split(/\r?\n\r?\n/);

                // 保留尚未接收完整的事件
                buffer = events.pop() || '';

                for (const event of events) {
                    if (processSSEEvent(event, assistantIndex, mode)) {
                        finished = true;
                        break;
                    }
                }
            }

            // 刷新 UTF-8 解码器，取出最后残留的字符
            buffer += decoder.decode();

            // 处理连接结束时尚未出现空行分隔符的最后一个事件
            if (!finished && buffer.trim()) {
                finished = processSSEEvent(
                    buffer,
                    assistantIndex,
                    mode
                );
            }

            // 如果后端没有发送完成标记就结束连接，视为异常
            if (!finished) {
                throw new Error(
                    '服务器连接提前结束，未收到完整的响应，请重试。'
                );
            }
        } finally {
            // 释放读取器锁，避免资源长期占用
            reader.releaseLock();
        }
    }

    /**
     * 基础对话请求
     */
    async function sendBasicMessage(message, history, assistantIndex) {
        const response = await fetch(API_URLS.basic, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'text/event-stream',
            },
            body: JSON.stringify({
                message,
                history,
            }),
        });

        if (!response.ok) {
            const errorText = await response.text();

            throw new Error(
                `基础对话请求失败，HTTP ${response.status}：${errorText}`
            );
        }

        await readSSE(response, assistantIndex, 'basic');
    }

    /**
     * 订单 Agent 请求
     */
    async function sendOrderMessage(message, history, assistantIndex) {
        const response = await fetch(API_URLS.order, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'text/event-stream',
            },
            body: JSON.stringify({
                message,
                history,
            }),
        });

        if (!response.ok) {
            const errorText = await response.text();

            throw new Error(
                `订单 Agent 请求失败，HTTP ${response.status}：${errorText}`
            );
        }

        await readSSE(response, assistantIndex, 'order');
    }

    /**
     * RAG 知识库请求
     */
    async function sendRagMessage(message, assistantIndex) {
        const result = await postJson(API_URLS.rag, {
            question: message,
        });

        if (!result.success) {
            throw new Error(
                result.message || '知识库问答失败'
            );
        }

        // 将知识库回答写入聊天消息
        messages.value[assistantIndex].content =
            result.answer || '知识库暂时没有返回回答。';
    }

    /**
     * LangGraph 智能中枢请求
     */
    // 基础对话
    async function sendBasicMessage(message, history, assistantIndex, signal) {
        const response = await fetch(API_URLS.basic, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'text/event-stream',
            },
            body: JSON.stringify({ message, history }),
            signal,
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`基础对话请求失败，HTTP ${response.status}：${errorText}`);
        }

        await readSSE(response, assistantIndex, 'basic');
    }

    // 订单 Agent
    async function sendOrderMessage(message, history, assistantIndex, signal) {
        const response = await fetch(API_URLS.order, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'text/event-stream',
            },
            body: JSON.stringify({ message, history }),
            signal,
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`订单 Agent 请求失败，HTTP ${response.status}：${errorText}`);
        }

        await readSSE(response, assistantIndex, 'order');
    }

    // RAG 知识库
    async function sendRagMessage(message, assistantIndex, signal) {
        const result = await postJson(
            API_URLS.rag,
            { question: message },
            signal
        );

        if (!result.success) {
            throw new Error(result.message || '知识库问答失败');
        }

        messages.value[assistantIndex].content =
            result.answer || '知识库暂时没有返回回答。';
    }

    // LangGraph 智能中枢
    async function sendHubMessage(message, history, assistantIndex, signal) {
        const response = await fetch(API_URLS.hub, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'text/event-stream',
            },
            body: JSON.stringify({ message, history }),
            signal,
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`智能中枢请求失败，HTTP ${response.status}：${errorText}`);
        }

        await readSSE(response, assistantIndex, 'hub');
    }

    // 当前正在执行的请求控制器
    let activeController = null;

    /**
     * 主动停止当前 AI 请求
     */
    function cancelMessage() {
        if (!activeController) return;

        // 先保存当前控制器，再清空引用
        const controller = activeController;
        activeController = null;

        // 中断网络请求
        controller.abort();

        // 立即恢复界面状态，允许用户发送下一条消息
        loading.value = false;

        // 清除之前的错误提示
        error.value = '';

        console.log('用户主动停止了 AI 请求');
    }

    /**
         * 发送消息
         *
         * @param {string} message 用户问题
         * @param {string} mode 当前模式
     */
    async function sendMessage(message, mode = 'order') {
        // 防止空消息
        if (!message || !message.trim()) return;

        // 防止重复请求
        if (loading.value) return;

        // 防止传入未知模式
        if (!API_URLS[mode]) {
            error.value = '当前聊天模式不存在。';
            return;
        }

        // 清除上一次错误
        error.value = '';

        // 保存本次请求之前的聊天历史
        const history = messages.value.map(item => ({
            role: item.role,
            content: item.content,
        }));

        // 添加用户消息
        messages.value.push({
            role: 'user',
            content: message.trim(),
        });

        // 添加空的 AI 消息
        messages.value.push({
            role: 'assistant',
            content: '',
        });

        // 记录 AI 消息位置
        const assistantIndex = messages.value.length - 1;

        // 为本次请求创建独立的取消控制器
        const controller = new AbortController();

        activeController = controller;
        loading.value = true;

        try {
            // 根据模式调用对应接口
            switch (mode) {
                case 'basic':
                    await sendBasicMessage(
                        message.trim(),
                        history,
                        assistantIndex,
                        controller.signal
                    );
                    break;

                case 'order':
                    await sendOrderMessage(
                        message.trim(),
                        history,
                        assistantIndex,
                        controller.signal
                    );
                    break;

                case 'rag':
                    await sendRagMessage(
                        message.trim(),
                        assistantIndex,
                        controller.signal
                    );
                    break;

                case 'hub':
                    await sendHubMessage(
                        message.trim(),
                        history,
                        assistantIndex,
                        controller.signal
                    );
                    break;

                default:
                    throw new Error('不支持的聊天模式');
            }

            // 防止空回答
            if (!messages.value[assistantIndex].content.trim()) {
                messages.value[assistantIndex].content =
                    '本次请求没有返回回答，请稍后重试。';
            }
        } catch (err) {
            // 用户主动取消，不作为普通错误处理
            if (controller.signal.aborted || err.name === 'AbortError') {
                const currentMessage = messages.value[assistantIndex];

                // 保留已经收到的回答内容
                if (currentMessage && currentMessage.content.trim()) {
                    currentMessage.content += '\n\n（已停止生成）';
                } else if (currentMessage) {
                    currentMessage.content = '已停止生成。';
                }

                return;
            }

            // 保存真正的请求错误
            error.value = err.message || 'AI 请求失败';

            messages.value[assistantIndex].content =
                '抱歉，本次请求暂时失败，请稍后重试。';

            console.error(`${mode} 模式请求异常：`, err);
        } finally {
            // 只有当前请求仍是活动请求，才能清理全局状态
            // 避免旧请求结束时影响新请求
            if (activeController === controller) {
                activeController = null;
                loading.value = false;
            }
        }
    }

    return {
        messages,
        loading,
        error,
        sendMessage,
        cancelMessage,
    };
}
