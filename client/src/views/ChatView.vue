<script setup>
import { ref } from 'vue';
import { useChat } from '../composables/useChat.js';

import ChatMessageList from '../components/chat/ChatMessageList.vue';
import ChatInput from '../components/chat/ChatInput.vue';

// 初始化聊天业务逻辑
const {
    messages,
    loading,
    error,
    sendMessage,
    cancelMessage, // 新增停止请求方法F
} = useChat();

// 输入框内容
const inputText = ref('');

// 当前选中的聊天模式
const activeMode = ref('basic');

// 四种聊天模式
const chatModes = [
    { key: 'basic', label: '基础对话', description: '普通 AI 智能问答' },
    { key: 'order', label: '订单查询', description: '订单与物流查询' },
    { key: 'rag', label: '知识库', description: '企业知识检索问答' },
    { key: 'hub', label: '智能中枢', description: '多 Agent 智能调度' },
];

// 当前模式
const currentMode = () => {
    return chatModes.find(item => item.key === activeMode.value);
};

// 切换模式
function switchMode(mode) {
    if (loading.value) return;
    activeMode.value = mode;
}

/**
 * 处理发送/停止操作
 */
async function handleSend() {
    // AI 正在回复时，点击按钮执行停止
    if (loading.value) {
        cancelMessage();
        return;
    }

    const message = inputText.value.trim();

    if (!message) return;

    inputText.value = '';
    await sendMessage(message, activeMode.value);
}
</script>

<template>
    <main class="workspace">

        <!-- 顶部品牌区域：全屏、无卡片 -->
        <header class="system-header">
            <div class="header-inner">
                <div class="brand">
                    <div class="brand-logo">购</div>

                    <div class="brand-text">
                        <h1>极速购 AI</h1>
                        <span>企业级智能客服平台</span>
                    </div>
                </div>

                <div class="header-status">
                    <span class="status-dot"></span>
                    <span>AI 服务运行中</span>
                </div>
            </div>
        </header>

        <!-- 模式导航：与顶部背景自然融合 -->
        <nav class="mode-navigation" aria-label="聊天模式">
            <div class="navigation-inner">
                <button v-for="item in chatModes" :key="item.key" type="button" class="mode-item"
                    :class="{ active: activeMode === item.key }" :disabled="loading"
                    :aria-current="activeMode === item.key ? 'page' : undefined" @click="switchMode(item.key)">
                    <span class="mode-label">{{ item.label }}</span>
                    <span class="mode-description">
                        {{ item.description }}
                    </span>
                </button>
            </div>
        </nav>

        <!-- 当前模式信息 -->
        <section class="mode-toolbar">
            <div class="toolbar-inner">
                <div class="mode-breadcrumb">
                    <span>工作台</span>
                    <span class="breadcrumb-divider">/</span>
                    <strong>{{ currentMode()?.label }}</strong>
                </div>

                <span class="mode-hint">当前服务模式</span>
            </div>
        </section>

        <!-- 聊天内容：透明背景，最大宽度 1400px -->
        <section class="chat-content">

            <!-- 聊天标题 -->
            <div class="chat-heading">
                <div class="chat-avatar">购</div>

                <div class="chat-title">
                    <h2>小购智能客服</h2>
                    <p>您好，很高兴为您服务</p>
                </div>
            </div>

            <!-- 消息展示区域 -->
            <div class="message-area">
                <ChatMessageList :messages="messages" :loading="loading" />
            </div>

            <!-- 错误提示 -->
            <div v-if="error" class="error-message" role="alert">
                {{ error }}
            </div>

            <!-- 输入区域 -->
            <div class="input-area">
                <ChatInput v-model="inputText" :loading="loading" placeholder="请输入您想咨询的问题..." @send="handleSend"
                    @stop="handleSend" />
            </div>

            <div class="bottom-tip">
                内容由 AI 生成，请注意核实重要信息
            </div>

        </section>
    </main>
</template>

<style scoped>
/* ==============================
   全局工作台：统一柔和背景
================================ */
.workspace {
    width: 100%;
    min-height: 100vh;
    display: flex;
    flex-direction: column;
    background: #f5f7fb;
    color: #273449;
}

/* ==============================
   顶部品牌区域
================================ */
.system-header {
    width: 100%;
    flex-shrink: 0;
    background: transparent;
}

.header-inner {
    width: 100%;
    min-height: 82px;
    padding: 0 5%;
    display: flex;
    align-items: center;
    justify-content: space-between;
}

.brand {
    display: flex;
    align-items: center;
    gap: 13px;
}

.brand-logo {
    width: 42px;
    height: 42px;
    display: flex;
    align-items: center;
    justify-content: center;
    color: #fff;
    background: linear-gradient(135deg, #4f83e8, #3970d9);
    border-radius: 12px;
    font-size: 20px;
    font-weight: 700;
}

.brand-text h1 {
    margin: 0;
    color: #25334a;
    font-size: 19px;
    font-weight: 700;
    letter-spacing: 0.3px;
}

.brand-text span {
    display: block;
    margin-top: 4px;
    color: #929eb0;
    font-size: 12px;
}

.header-status {
    display: flex;
    align-items: center;
    gap: 9px;
    color: #8492a6;
    font-size: 13px;
}

.status-dot {
    width: 7px;
    height: 7px;
    background: #35b879;
    border-radius: 50%;
    box-shadow: 0 0 0 4px rgba(53, 184, 121, 0.10);
}

/* ==============================
   导航区域：不再使用白色背景
================================ */
.mode-navigation {
    width: 100%;
    flex-shrink: 0;
    background: transparent;
    border-bottom: 1px solid #e8edf5;
}

.navigation-inner {
    width: 100%;
    padding: 0 5%;
    display: flex;
    align-items: stretch;
    gap: 10px;
}

.mode-item {
    position: relative;
    min-width: 126px;
    padding: 15px 17px 17px;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 6px;
    color: #7c899d;
    background: transparent;
    border: none;
    border-radius: 9px 9px 0 0;
    cursor: pointer;
    transition: all 0.2s ease;
}

.mode-label {
    font-size: 14px;
    font-weight: 600;
}

.mode-description {
    color: #a1adbd;
    font-size: 11px;
}

.mode-item:hover:not(:disabled) {
    color: #3975dc;
    background: rgba(255, 255, 255, 0.38);
}

.mode-item.active {
    color: #3975dc;
    background: rgba(226, 237, 255, 0.55);
}

.mode-item.active::after {
    position: absolute;
    right: 14px;
    bottom: 0;
    left: 14px;
    height: 2px;
    content: '';
    background: #4c82e5;
    border-radius: 2px;
}

.mode-item:disabled {
    cursor: not-allowed;
    opacity: 0.6;
}

/* ==============================
   当前模式信息
================================ */
.mode-toolbar {
    width: 100%;
    flex-shrink: 0;
}

.toolbar-inner {
    width: 100%;
    min-height: 48px;
    padding: 0 5%;
    display: flex;
    align-items: center;
    justify-content: space-between;
}

.mode-breadcrumb {
    display: flex;
    align-items: center;
    gap: 10px;
    color: #a0aabd;
    font-size: 12px;
}

.mode-breadcrumb strong {
    color: #64748b;
    font-weight: 600;
}

.breadcrumb-divider {
    color: #cbd3df;
}

.mode-hint {
    color: #a6b0bf;
    font-size: 12px;
}

/* ==============================
   聊天内容区域：最大宽度 1400px
   不使用白色卡片背景
================================ */
.chat-content {
    width: 100%;
    max-width: 1280px;
    min-height: 0;
    flex: 1;
    margin: 0 auto;
    padding: 26px 36px 20px;
    display: flex;
    flex-direction: column;
    background: transparent;
}

/* 聊天标题 */
.chat-heading {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    gap: 12px;
    margin-bottom: 20px;
}

.chat-avatar {
    width: 40px;
    height: 40px;
    display: flex;
    align-items: center;
    justify-content: center;
    color: #fff;
    background: linear-gradient(135deg, #6795ed, #4479df);
    border-radius: 12px;
    font-size: 18px;
    font-weight: 700;
}

.chat-title h2 {
    margin: 0;
    color: #344258;
    font-size: 15px;
    font-weight: 650;
}

.chat-title p {
    margin: 4px 0 0;
    color: #9aa6b6;
    font-size: 12px;
}

/* 消息展示区域 */
.message-area {
    min-height: 200px;
    flex: 1;
    overflow: hidden;
}

/* 错误提示 */
.error-message {
    flex-shrink: 0;
    margin: 12px 0;
    padding: 12px 16px;
    color: #c0392b;
    background: rgba(255, 241, 239, 0.8);
    border: 1px solid #f7dcd7;
    border-radius: 9px;
    font-size: 13px;
    line-height: 1.6;
}

/* 输入区域 */
.input-area {
    width: 100%;
    flex-shrink: 0;
    padding-top: 16px;
}

/* 底部提示 */
.bottom-tip {
    padding-top: 12px;
    color: #a5afbd;
    font-size: 11px;
    text-align: center;
}

/* ==============================
   移动端适配
================================ */
@media (max-width: 768px) {
    .header-inner {
        min-height: 68px;
        padding: 0 18px;
    }

    .navigation-inner {
        padding: 0 12px;
        gap: 3px;
        overflow-x: auto;
    }

    .mode-item {
        min-width: 108px;
        padding: 14px 12px 15px;
    }

    .toolbar-inner {
        padding: 0 18px;
    }

    .chat-content {
        padding: 20px 18px 16px;
    }
}

@media (max-width: 480px) {
    .brand-text h1 {
        font-size: 16px;
    }

    .brand-text span {
        font-size: 10px;
    }

    .header-status {
        font-size: 11px;
    }

    .mode-description {
        font-size: 10px;
    }

    .mode-hint {
        display: none;
    }
}
</style>
