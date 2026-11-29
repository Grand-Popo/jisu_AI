
import { Annotation, StateGraph, START, END } from "@langchain/langgraph";
import { classifyIntent } from "./intent-router.js";
import { basicChatChain } from "../chains/basic-chat.js";
import { customerAgent } from "../agents/customer-agent.js";
import { askRag } from "../chains/rag-chain.js";

/**
 * 定义智能中枢的共享状态
 */
const CustomerState = Annotation.Root({
    // 用户本轮提出的问题
    message: Annotation(),

    // 历史对话
    history: Annotation({
        reducer: (_, value) => value,
        default: () => [],
    }),

    // 意图识别结果
    intent: Annotation(),

    // 最终回答
    answer: Annotation(),
});

/**
 * 节点一：识别用户意图
 * 注意：节点名 classifyIntent 与状态字段 intent 不同
 */
async function intentNode(state) {
    const intent = await classifyIntent(state.message);

    console.log("[智能中枢] 识别意图：", intent);

    return { intent };
}

/**
 * 节点二：基础对话
 */
async function basicNode(state) {
    const answer = await basicChatChain.invoke({
        current_time: new Date().toLocaleString("zh-CN"),
        chat_history: state.history,
        user_input: state.message,
    });

    return { answer };
}

/**
 * 节点三：订单查询
 */
async function orderNode(state) {
    const result = await customerAgent.invoke({
        input: state.message,
        chat_history: state.history,
    });

    return { answer: result.output };
}

/**
 * 节点四：知识库问答
 */
async function ragNode(state) {
    const answer = await askRag(state.message);

    return { answer };
}

/**
 * 根据识别结果选择业务节点
 */
function routeByIntent(state) {
    switch (state.intent) {
        case "basic":
            return "basic";
        case "order":
            return "order";
        case "rag":
            return "rag";
        default:
            return "basic";
    }
}

/**
 * 创建 LangGraph 状态图
 */
const customerGraph = new StateGraph(CustomerState)
    // 注册节点：节点名称不能与状态字段重名
    .addNode("classifyIntent", intentNode)
    .addNode("basic", basicNode)
    .addNode("order", orderNode)
    .addNode("rag", ragNode)

    // 开始后先执行意图识别
    .addEdge(START, "classifyIntent")

    // 根据意图选择业务节点
    .addConditionalEdges("classifyIntent", routeByIntent, {
        basic: "basic",
        order: "order",
        rag: "rag",
    })

    // 业务节点执行完成后结束
    .addEdge("basic", END)
    .addEdge("order", END)
    .addEdge("rag", END);

/**
 * 编译状态图
 */
export const customerGraphApp = customerGraph.compile();
