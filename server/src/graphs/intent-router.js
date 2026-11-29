
import { ChatPromptTemplate } from "@langchain/core/prompts";
import { model } from "../models/deepseek.js";

/**
 * 智能中枢意图识别提示词
 * 将用户问题划分为三类：
 * basic：普通聊天
 * order：订单、物流相关问题
 * rag：商品知识、平台政策、售后知识
 */
const intentPrompt = ChatPromptTemplate.fromMessages([
    [
        "system",
        `你是极速购电商平台的意图识别助手。
请判断用户问题属于以下哪一种类型：

1. basic：普通聊天、问候、闲聊
2. order：订单查询、订单状态、物流信息
3. rag：商品知识、平台规则、售后政策、使用说明

你只能返回以下三个单词之一：
basic
order
rag

不要返回解释、标点或其他内容。`,
    ],
    ["human", "{user_input}"],
]);

/**
 * 意图识别函数
 * @param {string} userInput 用户输入的问题
 * @returns {Promise<string>} 意图类型
 */
export async function classifyIntent(userInput) {
    // 输入校验，避免空内容进入模型
    if (typeof userInput !== "string" || !userInput.trim()) {
        throw new Error("用户问题不能为空");
    }

    try {
        // 调用提示词与模型，获得意图分类结果
        const response = await intentPrompt.pipe(model).invoke({
            user_input: userInput.trim(),
        });

        // 清理模型返回内容，统一转为小写
        const intent = response.content
            .toString()
            .trim()
            .toLowerCase();

        // 防止模型返回不符合预期的分类
        if (["basic", "order", "rag"].includes(intent)) {
            return intent;
        }

        // 无法识别时，默认交给基础对话处理
        console.warn("意图识别结果异常，使用默认分类：", intent);
        return "basic";
    } catch (error) {
        console.error("意图识别失败：", error.message);
        throw new Error("智能中枢意图识别失败");
    }
}
