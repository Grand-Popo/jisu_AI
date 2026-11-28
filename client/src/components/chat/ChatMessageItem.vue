<script setup>
/**
 * 文件路径：client/src/components/chat/ChatMessageItem.vue
 *
 * 作用：
 * 1. 展示单条聊天消息
 * 2. 根据消息角色区分用户和 AI
 * 3. 统一管理消息头像、名称和气泡样式
 * 4. 支持 AI 正在生成时的状态提示
 *
 * 注意：
 * 本组件只负责展示，不负责发送消息和请求接口。
 */

// 接收父组件传递的数据
const props = defineProps({
    // 当前消息对象
    // 格式：{ role: 'user' | 'assistant', content: '消息内容' }
    message: {
        type: Object,
        required: true,
        validator(value) {
            // 校验消息角色是否合法
            return (
                ['user', 'assistant'].includes(value.role) &&
                typeof value.content === 'string'
            );
        },
    },

    // AI 是否正在生成回复
    loading: {
        type: Boolean,
        default: false,
    },
});

// 根据消息角色判断是否为用户消息
function isUserMessage() {
    return props.message.role === 'user';
}
</script>

<template>
    <div class="message-row" :class="isUserMessage() ? 'user' : 'assistant'">
        <!-- 消息头像 -->
        <div class="message-avatar">
            {{ isUserMessage() ? '我' : '购' }}
        </div>

        <!-- 消息内容 -->
        <div class="message-content">
            <!-- 消息发送者名称 -->
            <div class="message-role">
                {{ isUserMessage() ? '我' : '小购' }}
            </div>

            <!-- 消息气泡 -->
            <div class="message-bubble">
                <!-- 展示消息文本 -->
                <span>{{ props.message.content }}</span>

                <!-- AI 正在生成但还没有收到内容 -->
                <span v-if="
                    !isUserMessage() &&
                    props.loading &&
                    !props.message.content
                " class="typing">
                    小购正在思考
                    <span class="typing-dots">
                        <i></i>
                        <i></i>
                        <i></i>
                    </span>
                </span>
            </div>
        </div>
    </div>
</template>

<style scoped>
/* ==============================
   消息整体布局
================================ */
.message-row {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    width: 100%;
    margin-bottom: 24px;
}

/* 用户消息整体靠右 */
.message-row.user {
    flex-direction: row-reverse;
}

/* ==============================
   消息头像
================================ */
.message-avatar {
    width: 38px;
    height: 38px;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;

    color: #ffffff;
    background: linear-gradient(135deg, #4388ff, #2865e8);
    border-radius: 50%;

    font-size: 14px;
    font-weight: 600;
}

/* 用户头像使用不同颜色 */
.message-row.user .message-avatar {
    background: #64748b;
}

/* ==============================
   消息内容
================================ */
.message-content {
    display: flex;
    flex-direction: column;
    align-items: flex-start;

    width: fit-content;
    max-width: min(75%, 720px);
    min-width: 0;
}

/* 用户消息内容靠右 */
.message-row.user .message-content {
    align-items: flex-end;
}

/* 消息发送者名称 */
.message-role {
    margin-bottom: 7px;
    color: #94a3b8;
    font-size: 12px;
}

/* ==============================
   消息气泡
================================ */
.message-bubble {
    padding: 13px 17px;

    color: #334155;
    background: #f1f5f9;

    border: 1px solid #edf1f6;
    border-radius: 4px 16px 16px 16px;

    font-size: 14px;
    line-height: 1.8;

    /* 保留换行，同时允许长文本换行 */
    white-space: pre-wrap;
    overflow-wrap: anywhere;
}

/* 用户消息气泡 */
.message-row.user .message-bubble {
    color: #ffffff;
    background: linear-gradient(135deg, #4388ff, #3478f6);

    border: none;
    border-radius: 16px 4px 16px 16px;
}

/* ==============================
   AI 思考状态
================================ */
.typing {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    color: #94a3b8;
}

/* 三个动态小圆点 */
.typing-dots {
    display: inline-flex;
    align-items: center;
    gap: 3px;
}

.typing-dots i {
    width: 4px;
    height: 4px;
    background: #94a3b8;
    border-radius: 50%;
    animation: typing 1.2s infinite ease-in-out;
}

.typing-dots i:nth-child(2) {
    animation-delay: 0.2s;
}

.typing-dots i:nth-child(3) {
    animation-delay: 0.4s;
}

@keyframes typing {

    0%,
    60%,
    100% {
        opacity: 0.35;
        transform: translateY(0);
    }

    30% {
        opacity: 1;
        transform: translateY(-4px);
    }
}

/* ==============================
   移动端适配
================================ */
@media (max-width: 600px) {
    .message-row {
        gap: 8px;
        margin-bottom: 18px;
    }

    .message-avatar {
        width: 32px;
        height: 32px;
        font-size: 12px;
    }

    .message-content {
        max-width: 85%;
    }

    .message-bubble {
        padding: 11px 13px;
        font-size: 13px;
    }
}
</style>
