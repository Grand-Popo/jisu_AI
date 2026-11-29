
/**
 * PostgreSQL + pgvector 向量存储模块
 *
 * 主要职责：
 * 1. 建立 PostgreSQL 连接池
 * 2. 接收 LangChain Document 文档数组
 * 3. 调用 Embedding 模型生成向量
 * 4. 将文本、向量和元数据保存到数据库
 */

import "dotenv/config";
import pg from "pg";
import { embeddings } from "../models/embedding.js";

const { Pool } = pg;

// 检查数据库配置
const requiredEnv = [
    "PG_HOST",
    "PG_PORT",
    "PG_USER",
    "PG_PASSWORD",
    "PG_DATABASE",
];

for (const key of requiredEnv) {
    if (!process.env[key]?.trim()) {
        throw new Error(`缺少数据库环境变量：${key}`);
    }
}

// 创建 PostgreSQL 连接池
const pool = new Pool({
    host: process.env.PG_HOST,
    port: Number(process.env.PG_PORT),
    user: process.env.PG_USER,
    password: process.env.PG_PASSWORD,
    database: process.env.PG_DATABASE,

    // 连接池配置
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000,
});

// 监听连接池错误，避免后台连接错误无人处理
pool.on("error", (error) => {
    console.error("PostgreSQL 连接池发生错误：", error.message);
});

/**
 * 将文档数组保存到向量数据库
 *
 * @param {import("@langchain/core/documents").Document[]} documents
 *   LangChain Document 文档数组
 *
 * @returns {Promise<object>} 入库结果
 */
export async function addDocuments(documents) {
    // 检查输入
    if (!Array.isArray(documents) || documents.length === 0) {
        throw new Error("待入库的文档不能为空");
    }

    // 检查每个文档的内容
    for (const doc of documents) {
        if (!doc.pageContent?.trim()) {
            throw new Error("文档中存在空文本块");
        }
    }

    // 获取数据库客户端
    const client = await pool.connect();

    try {
        // 开启事务
        await client.query("BEGIN");

        let insertedCount = 0;

        // 每次处理 10 个文本块，控制内存和接口请求压力
        for (let i = 0; i < documents.length; i += 10) {
            const batch = documents.slice(i, i + 10);

            // 提取文本内容
            const texts = batch.map((doc) => doc.pageContent);

            // 批量生成 Embedding 向量
            const vectors = await embeddings.embedDocuments(texts);

            if (vectors.length !== batch.length) {
                throw new Error("Embedding 返回的向量数量与文档数量不一致");
            }

            // 逐条保存当前批次
            for (let j = 0; j < batch.length; j++) {
                const doc = batch[j];
                const vector = vectors[j];

                // 检查向量维度
                if (!Array.isArray(vector) || vector.length !== 2048) {
                    throw new Error(
                        `第 ${i + j + 1} 个向量维度异常：${vector?.length ?? 0}`
                    );
                }

                // 检查向量数值，防止异常数据进入数据库
                if (
                    vector.some((value) => !Number.isFinite(value)) ||
                    !vector.some((value) => value !== 0)
                ) {
                    throw new Error(`第 ${i + j + 1} 个向量数据异常`);
                }

                // pgvector 接受 [数值1,数值2,...] 格式
                const vectorString = `[${vector.join(",")}]`;

                // 提取文档来源
                const source = doc.metadata?.source || "unknown";

                // 提取文本块编号
                const chunkIndex = Number.isInteger(doc.metadata?.chunkIndex)
                    ? doc.metadata.chunkIndex
                    : i + j;

                // 使用参数化 SQL，避免 SQL 注入
                await client.query(
                    `
          INSERT INTO knowledge_documents
            (source, content, embedding, chunk_index, metadata)
          VALUES
            ($1, $2, $3::vector, $4, $5::jsonb)
          `,
                    [
                        source,
                        doc.pageContent,
                        vectorString,
                        chunkIndex,
                        JSON.stringify(doc.metadata || {}),
                    ]
                );

                insertedCount++;
            }
        }

        // 所有文档保存成功，提交事务
        await client.query("COMMIT");

        return {
            success: true,
            insertedCount,
            message: "知识库文档向量入库成功",
        };
    } catch (error) {
        // 尝试回滚事务，避免部分数据写入
        try {
            await client.query("ROLLBACK");
        } catch (rollbackError) {
            // 回滚失败时单独记录，不能覆盖最初的业务异常
            console.error("数据库事务回滚失败：", rollbackError.message);
        }

        // 记录最初的入库异常
        console.error("知识库向量入库失败：", error.message);

        // 继续抛出最初的异常，方便上层统一处理
        throw error;
    } finally {
        // 无论成功还是失败，都释放数据库连接
        client.release();
    }
}

/**
 * 关闭数据库连接池
 * 在应用退出时调用
 */
export async function closeVectorStore() {
    await pool.end();
}
