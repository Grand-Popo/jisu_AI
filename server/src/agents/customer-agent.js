
/**
 * 文件路径：server/src/agents/customer-agent.js
 *
 * 作用：创建极速购订单查询 Agent。
 *
 * 核心职责：
 * 1. 将 DeepSeek 模型与订单工具组合起来
 * 2. 使用 ReAct 机制执行工具调用
 * 3. 返回最终回答和中间工具调用步骤
 * 4. 对模型输出解析错误进行恢复处理
 */

// 引入 LangChain 的 ReAct Agent 创建方法和执行器
import { createReactAgent, AgentExecutor } from 'langchain/agents';

// 引入 DeepSeek 对话模型
import { model } from '../models/deepseek.js';

// 引入订单查询工具
import { orderTools } from '../tools/order-tools.js';

// 引入 Prompt 模板
import { ChatPromptTemplate } from '@langchain/core/prompts';

/**
 * 创建 ReAct Agent 专用 Prompt。
 *
 * createReactAgent 要求 Prompt 必须包含：
 * {tools}
 * {tool_names}
 * {agent_scratchpad}
 *
 * 这里额外保留 {chat_history} 和 {input}，
 * 分别用于聊天历史和当前用户问题。
 */
const agentPrompt = ChatPromptTemplate.fromMessages([
    [
        'system',
        `你是极速购电商平台的订单客服助手，名字叫小购。

你的工作是帮助用户查询订单详情、订单状态和物流信息。

请遵守以下规则：
1. 用户询问订单详情时，调用订单查询工具。
2. 用户询问物流情况时，调用物流查询工具。
3. 用户询问自己的全部订单时，调用用户订单查询工具。
4. 必须根据工具返回的真实数据回答，不允许编造订单信息。
5. 如果订单不存在，要明确告知用户。
6. 使用友好、简洁的中文回答用户。

你可以使用以下工具：
{tools}

允许使用的工具名称：
{tool_names}

你必须严格按照 ReAct 格式输出。

需要调用工具时，必须按照以下顺序输出三项内容：

Thought: 用中文说明调用工具的原因
Action: 填写一个允许使用的工具名称
Action Input: 填写该工具需要的 JSON 参数

工具调用格式示例说明：
Action 应填写工具名称本身。
Action Input 应填写合法的 JSON 对象。
不要将工具名称和参数写在同一行。

工具执行完成后，根据工具返回的真实结果回答用户：

Thought: 用中文说明判断依据
Final Answer: 用中文回答用户的问题

特别注意：
1. 必须使用英文标签 Thought、Action、Action Input、Final Answer。
2. 不允许使用中文标签代替英文标签。
3. Action 必须与允许使用的工具名称完全一致。
4. Action Input 必须是合法 JSON，参数名称必须符合工具定义。
5. 查询订单详情和物流时，使用 orderId 参数。
6. 查询用户订单时，使用 userId 参数。
7. 必须先调用工具，再根据工具返回结果回答用户。
8. 不允许编造订单状态、商品信息和物流信息。
9. 每次只调用一个工具，等待工具结果后再决定下一步。
10. 如果工具返回订单不存在，必须如实告知用户。
11. 不要输出 Markdown 代码围栏包裹的 ReAct 内容。
12. 不要在 Action 和 Action Input 之间插入其他解释文字。`,
    ],

    // 保留之前的聊天记录
    ['placeholder', '{chat_history}'],

    [
        'human',
        `用户问题：{input}

{agent_scratchpad}`,
    ],
]);

/**
 * 创建 ReAct Agent。
 *
 * llm：负责理解用户问题和生成工具调用指令
 * tools：Agent 可以使用的订单查询工具
 * prompt：Agent 使用的提示词模板
 */
const agent = await createReactAgent({
    llm: model,
    tools: orderTools,
    prompt: agentPrompt,
});

/**
 * 创建 Agent 执行器。
 *
 * AgentExecutor 负责：
 * 1. 调用模型生成行动计划
 * 2. 解析模型输出
 * 3. 执行对应工具
 * 4. 将工具结果交给模型
 * 5. 返回最终回答
 */
export const customerAgent = new AgentExecutor({
    agent,
    tools: orderTools,

    // 最多允许连续执行 5 轮工具调用，避免无限循环
    maxIterations: 5,

    // 返回中间步骤，方便前端展示工具调用过程
    returnIntermediateSteps: true,

    // 开发阶段开启详细日志
    verbose: true,

    // 当模型输出不符合 ReAct 格式时，
    // 将解析错误反馈给模型，让模型尝试重新生成
    handleParsingErrors: true,
});
