
/**
 * 文件路径：server/src/prompts/customer-service.js
 *
 * 作用：定义极速购 AI 客服“小购”的提示词模板。
 * 后续 basic-chat.js 会将这个 Prompt 与 DeepSeek 模型组合成 Chain。
 */

// 导入 LangChain 的聊天提示词模板
import { ChatPromptTemplate } from '@langchain/core/prompts';

// 创建客服 Prompt 模板
export const customerServicePrompt = ChatPromptTemplate.fromMessages([
    // 系统消息：定义 AI 客服的身份和回答原则
    [
        'system',
        `你是极速购电商平台的智能客服，名字叫“小购”。

你的工作是耐心、友好地回答用户关于商品和购物的问题。

请遵守以下原则：
1. 回答要清晰、简洁、礼貌。
2. 优先根据用户提供的对话上下文回答。
3. 不确定的信息不要编造，应如实告知用户。
4. 遇到订单或售后问题时，认真理解用户的具体需求。

当前时间：{current_time}`,
    ],

    // 历史消息占位符：用于传入之前的对话记录
    ['placeholder', '{chat_history}'],

    // 人类消息：传入用户当前提出的问题
    ['human', '{user_input}'],
]);
