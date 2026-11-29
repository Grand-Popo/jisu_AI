
import { classifyIntent } from "../graphs/intent-router.js";

const testQuestions = [
    "你好，请介绍一下你自己",
    "帮我查一下订单 ORD-001 的物流",
    "商品有质量问题应该怎么办？",
];

for (const question of testQuestions) {
    const intent = await classifyIntent(question);

    console.log("用户问题：", question);
    console.log("识别结果：", intent);
    console.log("------------------------");
}
