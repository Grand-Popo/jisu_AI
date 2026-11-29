// server/src/scripts/test-vector-store.js

// 加载环境变量
import "dotenv/config";

// 引入文本切分模块
import { splitDocument } from "../utils/document-loader.js";

// 引入向量入库模块
import {
    addDocuments,
    closeVectorStore,
} from "../db/vector-store.js";

// 测试知识文本
const testContent = `
极速购平台售后服务政策：

1. 用户购买商品后，可以在符合平台规则的情况下申请退货或换货。
2. 商品出现质量问题时，用户可以联系平台客服申请售后处理。
3. 用户查询订单时，需要提供订单编号，以便客服准确查询。
4. 已发货订单可以查询物流信息，物流信息以承运商实际更新为准。
`;

// 测试数据来源
const source = "rag-test-20261129.md";

async function main() {
    try {
        console.log("第一步：开始切分测试文本...");

        // 将文本切分为 LangChain Document 数组
        const documents = await splitDocument(testContent, {
            source,
        });

        console.log(`文本切分完成，共生成 ${documents.length} 个 Chunk`);

        console.log("第二步：开始生成 Embedding 并写入数据库...");

        // 将文本和对应向量写入 PostgreSQL
        await addDocuments(documents);

        console.log("第三步：向量入库成功！");
        console.log(`本次写入 ${documents.length} 条知识记录`);
    } catch (error) {
        console.error("向量入库测试失败：", error.message);
        process.exitCode = 1;
    } finally {
        // 释放数据库连接池
        await closeVectorStore();
    }
}

main();