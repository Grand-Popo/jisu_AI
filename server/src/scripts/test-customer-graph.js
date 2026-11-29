
import { customerGraphApp } from "../graphs/customer-graph.js";

// 分别测试三种业务意图
const testQuestions = [
    "你好，请介绍一下你自己",
    "查一下订单 ORD-001 的物流",
    "商品有质量问题，我应该怎么办？",
];

for (const message of testQuestions) {
    console.log("\n========== 开始测试 ==========");
    console.log("用户问题：", message);

    try {
        const result = await customerGraphApp.invoke({
            message,
            history: [],
        });

        console.log("识别意图：", result.intent);
        console.log("最终回答：", result.answer);
    } catch (error) {
        console.error("测试失败：", error.message);
    }
}
