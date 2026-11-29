<script setup>
/**
 * 文件路径：client/src/components/chat/ChatInput.vue
 *
 * 作用：
 * 1. 提供聊天消息输入框
 * 2. 根据 AI 状态切换发送/停止按钮
 * 3. 支持 Enter 快捷发送
 * 4. 将发送和停止事件交给父组件处理
 *
 * 注意：本组件不直接请求后端接口。
 */

// 接收父组件传递的数据
const props = defineProps({
    // 输入框当前内容
    modelValue: {
        type: String,
        default: '',
    },

    // AI 是否正在回复
    loading: {
        type: Boolean,
        default: false,
    },

    // 输入框提示文字
    placeholder: {
        type: String,
        default: '请输入您想咨询的问题...',
    },
});

// 定义组件向父组件发送的事件
const emit = defineEmits([
    'update:modelValue',
    'send',
    'stop',
]);

/**
 * 监听输入框内容变化
 * 将最新内容通知父组件
 */
function handleInput(event) {
    emit('update:modelValue', event.target.value);
}

/**
 * 处理发送/停止按钮点击
 */
function handleAction() {
    // AI 正在回复：通知父组件停止请求
    if (props.loading) {
        emit('stop');
        return;
    }

    // AI 空闲：检查输入内容
    const message = props.modelValue.trim();

    if (!message) {
        return;
    }

    // 通知父组件发送消息
    emit('send');
}

/**
 * 处理键盘事件
 *
 * Enter：发送消息
 * Shift + Enter：保留换行（当前为单行输入框，因此不发送）
 */
function handleKeydown(event) {
    if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();

        // 正在回复时不允许通过 Enter 触发停止
        // 停止操作通过按钮完成
        if (!props.loading) {
            handleAction();
        }
    }
}
</script>

<template>
    <div class="chat-input-wrapper">
        <!-- 输入区域 -->
        <div class="input-main">
            <input :value="props.modelValue" type="text" :placeholder="props.placeholder" :disabled="props.loading"
                @input="handleInput" @keydown="handleKeydown" />

            <!-- 同一个按钮根据状态切换发送/停止 -->
            <button type="button" class="send-button" :class="{ 'stop-button': props.loading }"
                :disabled="!props.loading && !props.modelValue.trim()" @click="handleAction">
                <!-- AI 回复中显示停止图标 -->
                <span v-if="props.loading" class="stop-icon"></span>

                <span>
                    {{ props.loading ? '停止' : '发送' }}
                </span>
            </button>
        </div>

        <!-- 底部提示 -->
        <div class="input-footer">
            <span>Enter 发送消息</span>
            <span>内容由 AI 生成，请注意核实重要信息</span>
        </div>
    </div>
</template>

<style scoped>
/* 输入区域整体布局 */
.chat-input-wrapper {
    width: 100%;
    flex-shrink: 0;
    padding: 18px 28px 14px;
    background: #ffffff;
    border-top: 1px solid #edf0f5;
}

/* 输入框与按钮布局 */
.input-main {
    display: flex;
    align-items: center;
    gap: 12px;
}

/* 输入框 */
.input-main input {
    flex: 1;
    min-width: 0;
    height: 48px;
    padding: 0 17px;
    color: #334155;
    background: #ffffff;
    border: 1px solid #dce3ed;
    border-radius: 10px;
    outline: none;
    transition: border-color 0.2s, box-shadow 0.2s;
}

/* 输入框聚焦状态 */
.input-main input:focus {
    border-color: #4388ff;
    box-shadow: 0 0 0 3px rgba(67, 136, 255, 0.1);
}

/* 输入框禁用状态 */
.input-main input:disabled {
    background: #f8fafc;
    cursor: not-allowed;
}

/* 发送按钮 */
.send-button {
    width: 96px;
    height: 48px;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 7px;
    flex-shrink: 0;
    color: #ffffff;
    background: linear-gradient(135deg, #4388ff, #2865e8);
    border: none;
    border-radius: 10px;
    font-size: 14px;
    font-weight: 600;
    cursor: pointer;
    transition: opacity 0.2s, transform 0.2s, background 0.2s;
}

/* 发送按钮悬停 */
.send-button:hover:not(:disabled) {
    transform: translateY(-1px);
    box-shadow: 0 4px 12px rgba(52, 120, 246, 0.2);
}

/* 发送按钮禁用 */
.send-button:disabled {
    background: #b7c9eb;
    cursor: not-allowed;
    box-shadow: none;
}

/* 停止按钮样式 */
.send-button.stop-button {
    background: #e05252;
}

/* 停止按钮悬停 */
.send-button.stop-button:hover {
    background: #c93636;
}

/* 停止图标：正方形 */
.stop-icon {
    width: 12px;
    height: 12px;
    background: #ffffff;
    border-radius: 2px;
}

/* 底部提示 */
.input-footer {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    margin-top: 12px;
    color: #a0aec0;
    font-size: 12px;
}

/* 移动端适配 */
@media (max-width: 600px) {
    .chat-input-wrapper {
        padding: 14px 16px 12px;
    }

    .send-button {
        width: 76px;
    }

    .input-footer {
        justify-content: center;
    }

    .input-footer span:first-child {
        display: none;
    }
}
</style>
