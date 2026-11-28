<script setup>
/**
 * 文件路径：client/src/views/ChatView.vue
 *
 * 作用：
 * 1. 作为基础 AI 客服聊天页面的容器
 * 2. 组合聊天头部、消息列表和输入组件
 * 3. 管理用户输入和发送消息
 * 4. 调用 useChat.js 完成 AI 流式对话
 */

// Vue 响应式 API
import { ref } from 'vue';

// 导入聊天业务逻辑
import { useChat } from '../composables/useChat.js';

// 导入可复用聊天组件
import ChatHeader from '../components/chat/ChatHeader.vue';
import ChatMessageList from '../components/chat/ChatMessageList.vue';
import ChatInput from '../components/chat/ChatInput.vue';

// 初始化聊天业务逻辑
const {
    messages,
    loading,
    error,
    sendMessage,
} = useChat();

// 用户输入内容
const inputText = ref('');

/**
 * 处理发送消息
 *
 * 这里负责协调输入组件和聊天业务逻辑：
 * 1. 检查输入内容
 * 2. 清空输入框
 * 3. 调用 useChat 发送消息
 */
async function handleSend() {
    // 去除首尾空格
    const message = inputText.value.trim();

    // 输入为空或 AI 正在回复时不允许发送
    if (!message || loading.value) {
        return;
    }

    // 清空输入框
    inputText.value = '';

    // 调用聊天业务逻辑
    await sendMessage(message);
}
</script>

<template>
    <!-- 页面整体容器 -->
    <main class="chat-page">

        <!-- 聊天主面板 -->
        <section class="chat-card">

            <!-- 1. 客服头部组件 -->
            <ChatHeader title="极速购 AI 客服" avatar="购" status-text="小购为您服务" :online="true" />

            <!-- 2. 聊天消息列表组件 -->
            <ChatMessageList :messages="messages" :loading="loading" />

            <!-- 请求错误提示 -->
            <div v-if="error" class="error-message" role="alert">
                {{ error }}
            </div>

            <!-- 3. 聊天输入组件 -->
            <ChatInput v-model="inputText" :loading="loading" placeholder="请输入您想咨询的问题..." @send="handleSend" />

        </section>
    </main>
</template>

<style scoped>
/* ==============================
   页面整体布局
================================ */
.chat-page {
    width: 100%;
    min-height: 100vh;

    display: flex;
    align-items: center;
    justify-content: center;

    padding: 32px;

    background: #f5f7fb;
}

/* ==============================
   聊天主面板
================================ */
.chat-card {
    width: 100%;
    max-width: 1280px;

    height: calc(100vh - 64px);
    min-height: 560px;

    display: flex;
    flex-direction: column;

    overflow: hidden;

    background: #ffffff;

    border: 1px solid #edf0f5;
    border-radius: 20px;

    box-shadow:
        0 12px 40px rgba(15, 23, 42, 0.06),
        0 2px 8px rgba(15, 23, 42, 0.02);
}

/* ==============================
   错误提示
================================ */
.error-message {
    flex-shrink: 0;

    margin: 0 28px;
    padding: 10px 14px;

    color: #c0392b;
    background: #fff1ef;

    border: 1px solid #ffe0dc;
    border-radius: 8px;

    font-size: 13px;
    line-height: 1.6;
}

/* ==============================
   移动端适配
================================ */
@media (max-width: 600px) {
    .chat-page {
        min-height: 100vh;
        padding: 0;
    }

    .chat-card {
        width: 100%;
        height: 100vh;
        height: 100dvh;
        min-height: 0;

        border: none;
        border-radius: 0;
        box-shadow: none;
    }

    .error-message {
        margin: 0 16px;
    }
}
</style>
