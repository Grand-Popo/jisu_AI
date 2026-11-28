
// server/src/models/deepseek.js

// 导入 LangChain 提供的 ChatOpenAI 类
// 虽然名称中包含 OpenAI，但它也支持兼容 OpenAI API 协议的模型
import { ChatOpenAI } from '@langchain/openai';

// 加载 server/.env 中的环境变量
import 'dotenv/config';

// 创建 DeepSeek 对话模型实例
export const model = new ChatOpenAI({
    // 指定使用的模型名称
    modelName: process.env.MODEL_NAME || 'deepseek-chat',

    // 从环境变量中读取 DeepSeek API Key
    // 不要把真实 API Key 直接写在代码中
    openAIApiKey: process.env.DEEPSEEK_API_KEY,

    // 配置 DeepSeek API 的访问地址
    configuration: {
        baseURL:
            process.env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com/v1',
    },

    // 控制模型回答的随机性，数值越高通常越有创造性
    temperature: 0.7,

    // 当前先关闭流式模式，后续基础对话接口会实现流式输出
    streaming: false,
});
