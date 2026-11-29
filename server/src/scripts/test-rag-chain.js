
/**
 * 文件路径：server/src/scripts/test-rag-chain.js
 *
 * 测试完整 RAG 问答链
 */

import { askRag } from "../chains/rag-chain.js";
import { closeVectorSearch } from "../db/vector-search.js";

async function main() {
    try {
        // 模拟用户询问售后政策
        const question = "商品有质量问题，我应该怎么办？";

        console.log("用户问题：", question);
        console.log("\n正在检索知识并请求 DeepSeek...\n");

        // 调用 RAG 问答链
        const answer = await askRag(question);

        console.log("小购回答：");
        console.log(answer);
    } catch (error) {
        console.error("RAG 问答测试失败：", error.message);
        process.exitCode = 1;
    } finally {
        // 关闭向量检索数据库连接池
        await closeVectorSearch();
    }
}

main();
