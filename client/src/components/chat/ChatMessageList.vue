<script setup>
/**
 * 文件路径：client/src/components/chat/ChatMessageList.vue
 *
 * 作用：
 * 1. 展示完整聊天消息列表
 * 2. 复用 ChatMessageItem 子组件
 * 3. 没有聊天记录时展示欢迎界面
 * 4. 监听消息变化并自动滚动到底部
 */

import { ref, watch, nextTick } from 'vue';

// 导入单条消息展示组件
import ChatMessageItem from './ChatMessageItem.vue';

// 接收父组件传递的数据
const props = defineProps({
    // 所有聊天消息
    messages: {
        type: Array,
        default: () => [],
    },

    // AI 是否正在生成回复
    loading: {
        type: Boolean,
        default: false,
    },
});

// 聊天消息容器的 DOM 引用
const messageContainer = ref(null);

/**
 * 将聊天区域滚动到底部
 *
 * nextTick 的作用：
 * 等待 Vue 完成 DOM 更新后，再执行滚动操作。
 */
async function scrollToBottom() {
    await nextTick();

    if (messageContainer.value) {
        messageContainer.value.scrollTop =
            messageContainer.value.scrollHeight;
    }
}

/**
 * 监听消息列表变化
 *
 * deep: true：
 * 不仅监听数组增删，也监听消息对象内部 content 的变化。
 *
 * flush: 'post'：
 * 在 Vue 完成本次 DOM 更新后执行监听回调。
 */
watch(
    () => props.messages,
    () => {
        scrollToBottom();
    },
    {
        deep: true,
        flush: 'post',
    }
);

// 监听 loading 状态变化
// AI 开始回复或结束回复时，也更新滚动位置
watch(
    () => props.loading,
    () => {
        scrollToBottom();
    },
    {
        flush: 'post',
    }
);
</script>

<template>
    <!-- 消息列表滚动容器 -->
    <div ref="messageContainer" class="message-list">

        <!-- 没有聊天记录时展示欢迎界面 -->
        <div v-if="messages.length === 0" class="welcome-panel">
            <div class="welcome-avatar">
                购
            </div>

            <h2>你好，我是小购！</h2>

            <p>
                欢迎来到极速购，有什么商品或购物问题，
                都可以随时问我。
            </p>

            <div class="welcome-tips">
                <span>商品咨询</span>
                <span>订单查询</span>
                <span>售后服务</span>
            </div>
        </div>

        <!-- 有聊天记录时展示消息 -->
        <template v-else>
            <ChatMessageItem v-for="(item, index) in messages" :key="index" :message="item" :loading="loading &&
                index === messages.length - 1 &&
                item.role === 'assistant'
                " />
        </template>

    </div>
</template>

<style scoped>
/* ==============================
   消息列表区域
================================ */
.message-list {
    flex: 1;
    min-height: 0;
    width: 100%;

    padding: 28px 32px;

    overflow-y: auto;
    overflow-x: hidden;

    background: #ffffff;

    /* 平滑滚动 */
    scroll-behavior: smooth;
}

/* 自定义滚动条 */
.message-list::-webkit-scrollbar {
    width: 6px;
}

.message-list::-webkit-scrollbar-thumb {
    background: #dce3ed;
    border-radius: 10px;
}

.message-list::-webkit-scrollbar-track {
    background: transparent;
}

/* ==============================
   欢迎界面
================================ */
.welcome-panel {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;

    width: 100%;
    min-height: 100%;

    padding: 40px 20px;

    text-align: center;
}

/* 欢迎头像 */
.welcome-avatar {
    width: 76px;
    height: 76px;

    display: flex;
    align-items: center;
    justify-content: center;

    color: #ffffff;
    background: linear-gradient(135deg, #4388ff, #2865e8);

    border-radius: 24px;

    font-size: 34px;
    font-weight: 700;

    box-shadow: 0 10px 28px rgba(52, 120, 246, 0.2);
}

/* 欢迎标题 */
.welcome-panel h2 {
    margin: 22px 0 8px;

    color: #1e293b;
    font-size: 23px;
    font-weight: 700;
}

/* 欢迎说明 */
.welcome-panel p {
    max-width: 440px;

    margin: 0;

    color: #94a3b8;
    font-size: 14px;
    line-height: 1.8;
}

/* 欢迎快捷提示 */
.welcome-tips {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 10px;

    margin-top: 25px;
}

.welcome-tips span {
    padding: 8px 16px;

    color: #3478f6;
    background: #f0f5ff;

    border: 1px solid #e1ebff;
    border-radius: 20px;

    font-size: 12px;
}

/* ==============================
   移动端适配
================================ */
@media (max-width: 600px) {
    .message-list {
        padding: 20px 16px;
    }

    .welcome-avatar {
        width: 64px;
        height: 64px;
        font-size: 28px;
        border-radius: 20px;
    }

    .welcome-panel h2 {
        font-size: 20px;
    }
}
</style>
