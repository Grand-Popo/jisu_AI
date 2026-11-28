
/**
 * 文件路径：client/src/composables/useChat.js
 *
 * 作用：
 * 1. 封装订单 Agent 对话逻辑
 * 2. 向后端订单 Agent 接口发送聊天请求
 * 3. 使用 SSE 接收工具调用过程和最终回答
 * 4. 过滤 Agent 内部异常步骤，避免暴露给用户
 * 5. 使用 Vue ref 管理对话状态
 */

import { ref } from 'vue';

// 第二章订单 Agent 接口地址
const API_URL = 'http://localhost:3000/api/agent/stream';

// 只允许展示这些真实存在的订单工具
const TOOL_NAMES = {
    getOrderInfo: '订单详情查询',
    getLogistics: '物流信息查询',
    getUserOrders: '用户订单查询',
};

export function useChat() {
    // 保存所有聊天消息
    const messages = ref([]);

    // 标记当前是否正在等待 AI 回复
    const loading = ref(false);

    // 保存请求过程中出现的错误
    const error = ref('');

    /**
     * 发送消息并接收订单 Agent 的 SSE 响应
     *
     * @param {string} message 用户输入的问题
     */
    async function sendMessage(message) {
        // 防止发送空消息
        if (!message || !message.trim()) {
            return;
        }

        // 防止上一条请求尚未完成时重复发送
        if (loading.value) {
            return;
        }

        // 清除上一次错误
        error.value = '';

        // 保存发送请求之前的聊天历史
        const history = messages.value.map((item) => ({
            role: item.role,
            content: item.content,
        }));

        // 添加用户消息
        messages.value.push({
            role: 'user',
            content: message.trim(),
        });

        // 创建一条空的 AI 消息
        messages.value.push({
            role: 'assistant',
            content: '',
        });

        // 记录当前 AI 消息在数组中的位置
        const assistantIndex = messages.value.length - 1;

        loading.value = true;

        try {
            // 向后端订单 Agent 接口发送 POST 请求
            const response = await fetch(API_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'text/event-stream',
                },
                body: JSON.stringify({
                    message: message.trim(),
                    history,
                }),
            });

            // 检查 HTTP 响应状态
            if (!response.ok) {
                const errorText = await response.text();

                throw new Error(
                    `订单 Agent 请求失败，HTTP ${response.status}：${errorText}`
                );
            }

            // 检查响应流
            if (!response.body) {
                throw new Error('当前浏览器不支持读取流式响应');
            }

            // 获取响应流读取器
            const reader = response.body.getReader();

            // 使用 UTF-8 解码，避免中文乱码
            const decoder = new TextDecoder('utf-8');

            // 暂存尚未组成完整 SSE 事件的数据
            let buffer = '';

            // 标记是否收到结束事件
            let finished = false;

            // 持续读取后端推送的数据
            while (!finished) {
                const result = await reader.read();

                // 数据流结束
                if (result.done) {
                    break;
                }

                // 解码当前数据块
                buffer += decoder.decode(result.value, {
                    stream: true,
                });

                // SSE 事件使用空行分隔
                const events = buffer.split(/\r?\n\r?\n/);

                // 最后一段可能不完整，留到下一次读取
                buffer = events.pop() || '';

                // 处理完整 SSE 事件
                for (const event of events) {
                    const lines = event.split(/\r?\n/);

                    // 获取当前事件中的 data 内容
                    const dataLines = lines
                        .filter((line) => line.startsWith('data:'))
                        .map((line) => line.slice(5).trimStart());

                    if (dataLines.length === 0) {
                        continue;
                    }

                    const data = dataLines.join('\n').trim();

                    // 兼容 [DONE] 结束标记
                    if (data === '[DONE]') {
                        finished = true;
                        break;
                    }

                    let parsed;

                    try {
                        parsed = JSON.parse(data);
                    } catch (parseError) {
                        console.error('SSE 数据解析失败：', parseError);
                        continue;
                    }

                    // 根据 Agent 返回的事件类型分别处理
                    switch (parsed.type) {
                        case 'step': {
                            /**
                             * 只展示真实订单工具。
                             *
                             * LangChain 可能返回 _Exception，
                             * 它属于内部异常步骤，不是业务工具。
                             * 因此不展示给用户。
                             */
                            const toolName = TOOL_NAMES[parsed.tool];

                            // 未知工具或内部异常步骤直接跳过
                            if (!toolName) {
                                console.warn(
                                    '已过滤非业务工具步骤：',
                                    parsed.tool
                                );
                                break;
                            }

                            // 展示真实工具调用过程
                            messages.value[assistantIndex].content +=
                                `正在执行：${toolName}\n`;

                            break;
                        }

                        case 'answer': {
                            // 接收 Agent 最终生成的回答
                            messages.value[assistantIndex].content +=
                                parsed.content || '';

                            break;
                        }

                        case 'error': {
                            // 处理后端通过 SSE 返回的错误
                            throw new Error(
                                parsed.message || '订单 Agent 执行失败'
                            );
                        }

                        case 'done': {
                            // Agent 本次执行完成
                            finished = true;
                            break;
                        }

                        default: {
                            console.warn(
                                '收到未知的 Agent SSE 事件：',
                                parsed
                            );
                        }
                    }

                    if (finished) {
                        break;
                    }
                }
            }

            // 刷新解码器，处理最后残留的字符
            buffer += decoder.decode();

            // 如果 Agent 没有返回任何内容，给出提示
            if (!messages.value[assistantIndex].content.trim()) {
                messages.value[assistantIndex].content =
                    '本次查询没有返回结果，请稍后重试。';
            }

        } catch (err) {
            // 保存错误信息
            error.value = err.message || '订单 Agent 请求失败';

            // 在聊天窗口显示错误提示
            messages.value[assistantIndex].content =
                '抱歉，订单查询暂时失败，请稍后重试。';

            // 输出详细错误，方便开发阶段排查
            console.error('订单 Agent 请求异常：', err);

        } finally {
            // 无论成功还是失败，都结束加载状态
            loading.value = false;
        }
    }

    // 将状态和方法暴露给 Vue 页面
    return {
        messages,
        loading,
        error,
        sendMessage,
    };
}
