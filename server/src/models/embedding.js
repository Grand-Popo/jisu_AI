
/**
 * 智谱 Embedding 模型配置
 *
 * 直接调用智谱官方 OpenAI 兼容接口，
 * 同时继承 LangChain Embeddings 抽象类，
 * 确保后续可以接入 LangChain 向量数据库。
 */

import "dotenv/config";
import { Embeddings } from "@langchain/core/embeddings";

// 检查必要环境变量
const requiredEnv = ["ZHIPU_API_KEY", "EMBEDDING_MODEL"];

for (const key of requiredEnv) {
    if (!process.env[key]?.trim()) {
        throw new Error(`缺少必要的环境变量：${key}`);
    }
}

/**
 * 自定义智谱 Embedding 类
 */
class ZhipuEmbeddings extends Embeddings {
    constructor() {
        super({});

        this.apiKey = process.env.ZHIPU_API_KEY;
        this.model = process.env.EMBEDDING_MODEL;
        this.baseURL = "https://open.bigmodel.cn/api/paas/v4/embeddings";
        this.dimensions = 2048;
    }

    /**
     * 批量文本转换为向量
     *
     * @param {string[]} texts 待转换的文本数组
     * @returns {Promise<number[][]>} 向量数组
     */
    async embedDocuments(texts) {
        if (!Array.isArray(texts) || texts.length === 0) {
            return [];
        }

        // 分批请求，避免一次提交过多文本
        const results = [];

        for (let i = 0; i < texts.length; i += 10) {
            const batch = texts.slice(i, i + 10);

            const response = await fetch(this.baseURL, {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${this.apiKey}`,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    model: this.model,
                    input: batch,
                }),
            });

            // 读取接口返回
            const data = await response.json();

            // 检查 HTTP 请求是否成功
            if (!response.ok) {
                throw new Error(
                    `智谱 Embedding 请求失败：${response.status}，${data.error?.message ?? data.message ?? "未知错误"
                    }`
                );
            }

            // 检查接口是否返回向量数据
            if (!Array.isArray(data.data) || data.data.length !== batch.length) {
                throw new Error("智谱 Embedding 返回的数据数量不正确");
            }

            // 按照 index 排序，确保向量与原始文本顺序一致
            const sortedData = [...data.data].sort(
                (a, b) => a.index - b.index
            );

            for (const item of sortedData) {
                const vector = item.embedding;

                // 检查向量维度
                if (!Array.isArray(vector) || vector.length !== this.dimensions) {
                    throw new Error(
                        `Embedding 维度异常，预期 ${this.dimensions}，实际 ${vector?.length ?? 0}`
                    );
                }

                // 检查向量是否全部为零或包含非法数值
                const hasNonZero = vector.some((value) => value !== 0);
                const hasInvalid = vector.some((value) => !Number.isFinite(value));

                if (!hasNonZero || hasInvalid) {
                    throw new Error("Embedding 向量异常：全零或包含非法数值");
                }

                results.push(vector);
            }
        }

        return results;
    }

    /**
     * 单条文本转换为向量
     *
     * @param {string} text 用户输入文本
     * @returns {Promise<number[]>} 向量
     */
    async embedQuery(text) {
        const vectors = await this.embedDocuments([text]);
        return vectors[0];
    }
}

// 导出实例，供其他模块使用
export const embeddings = new ZhipuEmbeddings();
