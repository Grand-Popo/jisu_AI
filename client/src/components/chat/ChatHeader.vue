<script setup>
/**
 * 文件路径：client/src/components/chat/ChatHeader.vue
 *
 * 作用：
 * 1. 展示 AI 客服头像和名称
 * 2. 展示客服在线状态
 * 3. 作为独立组件供聊天页面和其他业务页面复用
 */

// 接收父组件传递的客服信息
const props = defineProps({
    // 客服名称
    title: {
        type: String,
        default: '极速购 AI 客服',
    },

    // 客服头像文字
    avatar: {
        type: String,
        default: '购',
    },

    // 客服状态描述
    statusText: {
        type: String,
        default: '小购为您服务',
    },

    // 是否在线
    online: {
        type: Boolean,
        default: true,
    },
});
</script>

<template>
    <header class="chat-header">
        <!-- 客服头像 -->
        <div class="header-avatar">
            {{ props.avatar }}
        </div>

        <!-- 客服基本信息 -->
        <div class="header-info">
            <h1>{{ props.title }}</h1>

            <div class="header-status">
                <span class="status-dot" :class="{ offline: !props.online }"></span>

                <span>{{ props.statusText }}</span>
            </div>
        </div>
    </header>
</template>

<style scoped>
/* 头部整体布局 */
.chat-header {
    display: flex;
    align-items: center;
    gap: 15px;
    flex-shrink: 0;
    padding: 20px 28px;
    background: #ffffff;
    border-bottom: 1px solid #edf0f5;
}

/* 客服头像 */
.header-avatar {
    width: 52px;
    height: 52px;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;

    color: #ffffff;
    background: linear-gradient(135deg, #4388ff, #2865e8);
    border-radius: 50%;

    font-size: 23px;
    font-weight: 700;

    box-shadow: 0 4px 12px rgba(52, 120, 246, 0.18);
}

/* 客服信息 */
.header-info {
    display: flex;
    flex-direction: column;
    gap: 5px;
}

.header-info h1 {
    margin: 0;
    color: #1e293b;
    font-size: 18px;
    font-weight: 700;
    letter-spacing: 0.3px;
}

/* 在线状态 */
.header-status {
    display: flex;
    align-items: center;
    gap: 8px;

    color: #94a3b8;
    font-size: 13px;
}

/* 状态圆点 */
.status-dot {
    width: 8px;
    height: 8px;
    flex-shrink: 0;

    background: #20bd78;
    border-radius: 50%;

    box-shadow: 0 0 0 3px rgba(32, 189, 120, 0.1);
}

/* 离线状态 */
.status-dot.offline {
    background: #94a3b8;
    box-shadow: none;
}

/* 移动端适配 */
@media (max-width: 600px) {
    .chat-header {
        padding: 15px 18px;
    }

    .header-avatar {
        width: 44px;
        height: 44px;
        font-size: 20px;
    }

    .header-info h1 {
        font-size: 16px;
    }
}
</style>
