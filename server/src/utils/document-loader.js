
/**
 * RAG 文档加载与文本切分模块
 *
 * 主要职责：
 * 1. 接收原始知识库文本
 * 2. 将文本切分成多个小文本块
 * 3. 为每个文本块添加来源等元数据
 *
 * 后续流程：
 * 文本块 -> Embedding -> pgvector
 */

import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { Document } from "@langchain/core/documents";

/**
 * 创建文本切分器
 *
 * chunkSize：每个文本块的目标字符数
 * chunkOverlap：相邻文本块之间重叠的字符数
 */
const textSplitter = new RecursiveCharacterTextSplitter({
    // 每个文本块目标长度
    chunkSize: 500,

    // 相邻文本块保留 100 个字符的重叠
    chunkOverlap: 100,

    // 优先按照较完整的语义边界进行切分
    separators: [
        "\n\n", // 段落
        "\n",   // 换行
        "。",   // 中文句号
        "！",   // 中文感叹号
        "？",   // 中文问号
        "；",   // 中文分号
        "，",   // 中文逗号
        " ",    // 空格
        "",     // 最后按字符切分
    ],
});

/**
 * 将原始文本切分为 LangChain Document 数组
 *
 * @param {string} content 原始文档内容
 * @param {object} metadata 文档元数据
 * @returns {Promise<Document[]>} 切分后的文档数组
 */
export async function splitDocument(
    content,
    metadata = {}
) {
    // 检查输入内容
    if (typeof content !== "string" || !content.trim()) {
        throw new Error("文档内容不能为空，且必须是字符串");
    }

    // 创建原始 Document
    const document = new Document({
        pageContent: content.trim(),
        metadata: {
            source: metadata.source || "unknown",
            ...metadata,
        },
    });

    // 执行文本切分
    const documents = await textSplitter.splitDocuments([
        document,
    ]);

    // 为每个文本块添加编号，方便后续追踪
    return documents.map((doc, index) => {
        return new Document({
            pageContent: doc.pageContent,
            metadata: {
                ...doc.metadata,
                chunkIndex: index,
            },
        });
    });
}

/**
 * 直接切分字符串
 *
 * 适用于不需要 Document 元数据的场景。
 *
 * @param {string} content 原始文本
 * @returns {Promise<string[]>} 文本块数组
 */
export async function splitText(content) {
    if (typeof content !== "string" || !content.trim()) {
        throw new Error("待切分文本不能为空");
    }

    return textSplitter.splitText(content.trim());
}
