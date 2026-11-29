
/**
 * 文件路径：server/src/chains/rag-chain.js
 *
 * RAG 问答链：
 * 1. 接收用户问题
 * 2. 从向量数据库检索相关知识
 * 3. 将知识和问题传入 Prompt
 * 4. 调用 DeepSeek 生成回答
 * 5. 将模型输出转换为字符串
 */

// 导入 LangChain 字符串输出解析器
import { StringOutputParser } from "@langchain/core/output_parsers";

// 导入 LCEL 的数据传递组件
import { RunnablePassthrough } from "@langchain/core/runnables";

// 导入已经配置好的 DeepSeek 模型
import { model } from "../models/deepseek.js";

// 导入 RAG 专用 Prompt
import { ragPrompt } from "../prompts/rag.js";

// 导入向量相似度检索方法
import { searchSimilarDocuments } from "../db/vector-search.js";

/**
 * 格式化检索结果
 *
 * 将多个知识片段拼接成一个字符串，
 * 作为 Prompt 中的 context 变量。
 */
function formatDocuments(documents) {
    // 没有检索到知识时，返回明确提示
    if (!documents || documents.length === 0) {
        return "知识库中没有检索到相关内容。";
    }

    // 将每个知识片段及来源整理成文本
    return documents
        .map((doc, index) => {
            return [
                `参考资料 ${index + 1}`,
                `来源：${doc.source}`,
                `内容：${doc.content}`,
            ].join("\n");
        })
        .join("\n\n");
}

/**
 * 创建 RAG 问答链
 *
 * LCEL 执行顺序：
 * 输入问题
 *   ↓
 * 并行准备 question 和 context
 *   ↓
 * ragPrompt
 *   ↓
 * DeepSeek
 *   ↓
 * StringOutputParser
 */
export const ragChain = RunnablePassthrough.assign({
    // 根据用户问题检索相关知识，并整理成 context
    context: async (input) => {
        // 调用向量检索，默认取最相关的 3 条知识
        const documents = await searchSimilarDocuments(
            input.question,
            3
        );

        // 将检索结果转换成 Prompt 所需的字符串
        return formatDocuments(documents);
    },
})
    // 将 question 和 context 传给 RAG Prompt
    .pipe(ragPrompt)

    // 调用 DeepSeek 模型
    .pipe(model)

    // 将模型响应转换成字符串
    .pipe(new StringOutputParser());

/**
 * 对外提供统一的问答方法
 *
 * @param {string} question 用户问题
 * @returns {Promise<string>} 模型生成的回答
 */
export async function askRag(question) {
    // 校验用户输入
    if (typeof question !== "string" || !question.trim()) {
        throw new Error("用户问题不能为空");
    }

    // 调用 RAG Chain
    return await ragChain.invoke({
        question: question.trim(),
    });
}
