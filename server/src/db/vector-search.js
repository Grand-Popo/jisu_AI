
// server/src/db/vector-search.js

// 加载环境变量
import "dotenv/config";

// 引入 PostgreSQL 连接池
import pg from "pg";

// 引入已经验证成功的智谱 Embedding 模型
import { embeddings } from "../models/embedding.js";

const { Pool } = pg;

// 检查数据库配置，避免连接参数缺失
const requiredEnv = [
    "PG_HOST",
    "PG_PORT",
    "PG_USER",
    "PG_PASSWORD",
    "PG_DATABASE",
];

for (const key of requiredEnv) {
    if (!process.env[key]) {
        throw new Error(`缺少数据库环境变量：${key}`);
    }
}

// 创建数据库连接池
const pool = new Pool({
    host: process.env.PG_HOST,
    port: Number(process.env.PG_PORT),
    user: process.env.PG_USER,
    password: process.env.PG_PASSWORD,
    database: process.env.PG_DATABASE,
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000,
});

// 监听连接池错误
pool.on("error", (error) => {
    console.error("向量检索数据库连接池异常：", error.message);
});

/**
 * 根据用户问题检索相关知识
 *
 * @param {string} query 用户提出的问题
 * @param {number} topK 返回最相关的知识条数
 * @returns {Promise<Array>} 相关知识列表
 */
export async function searchSimilarDocuments(query, topK = 3) {
    // 检查用户问题
    if (typeof query !== "string" || !query.trim()) {
        throw new Error("检索问题不能为空");
    }

    // 限制返回数量，避免一次检索过多数据
    if (!Number.isInteger(topK) || topK < 1 || topK > 10) {
        throw new Error("topK 必须是 1 到 10 之间的整数");
    }

    try {
        // 第一步：将用户问题转换成向量
        const queryVector = await embeddings.embedQuery(query.trim());

        // 检查向量维度和数值，防止异常向量进入数据库
        if (
            queryVector.length !== 2048 ||
            queryVector.some((value) => !Number.isFinite(value))
        ) {
            throw new Error("查询向量维度或数值不正确");
        }

        // 第二步：转换成 pgvector 支持的向量字符串
        const vectorString = `[${queryVector.join(",")}]`;

        // 第三步：使用 halfvec 余弦距离检索
        // 注意：查询表达式必须与 HNSW 索引表达式保持一致
        // 使用参数化查询，避免 SQL 注入
        const result = await pool.query(
            `
            SELECT
                id,
                source,
                content,
                chunk_index,
                metadata,
                (embedding::halfvec(2048))
                    <=> $1::halfvec(2048) AS distance
            FROM knowledge_documents
            ORDER BY
                (embedding::halfvec(2048))
                    <=> $1::halfvec(2048)
            LIMIT $2
            `,
            [vectorString, topK]
        );

        // 第四步：返回检索结果
        return result.rows.map((row) => ({
            id: row.id,
            source: row.source,
            content: row.content,
            chunkIndex: row.chunk_index,
            metadata: row.metadata,
            distance: Number(row.distance),

            // 余弦相似度 = 1 - 余弦距离
            similarity: 1 - Number(row.distance),
        }));
    } catch (error) {
        console.error("向量相似度检索失败：", error.message);
        throw error;
    }
}

// 关闭连接池
export async function closeVectorSearch() {
    await pool.end();
}
