// server/src/scripts/test-vector-search.js

import {
    searchSimilarDocuments,
    closeVectorSearch,
} from "../db/vector-search.js";

async function main() {
    try {
        // 模拟用户提出的问题
        const query = "商品有质量问题，我应该怎么办？";

        console.log("开始检索：", query);

        // 检索最相关的 3 条知识
        const results = await searchSimilarDocuments(query, 3);

        console.log(`检索完成，共返回 ${results.length} 条结果`);

        // 打印检索结果
        for (const item of results) {
            console.log("\n------------------------------");
            console.log("知识 ID：", item.id);
            console.log("知识来源：", item.source);
            console.log("余弦距离：", item.distance);
            console.log("相似度：", item.similarity);
            console.log("知识内容：\n", item.content);
        }
    } catch (error) {
        console.error("检索测试失败：", error.message);
        process.exitCode = 1;
    } finally {
        // 释放数据库连接
        await closeVectorSearch();
    }
}

main();