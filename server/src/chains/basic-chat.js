
/**
 * 文件路径：server/src/chains/basic-chat.js
 *
 * 作用：将客服 Prompt、DeepSeek 模型和字符串解析器
 * 组合成一个完整的基础对话 Chain。
 */

// 1. 导入字符串输出解析器
// 模型默认返回 AIMessage，解析器负责提取其中的文本
import { StringOutputParser } from '@langchain/core/output_parsers';

// 2. 导入已经封装好的 DeepSeek 模型
import { model } from '../models/deepseek.js';

// 3. 导入客服 Prompt 模板
import { customerServicePrompt } from '../prompts/customer-service.js';

// 4. 创建字符串输出解析器
const parser = new StringOutputParser();

// 5. 使用 LCEL 管道组合三个步骤
// 执行顺序：Prompt → DeepSeek 模型 → 字符串解析器
export const basicChatChain = customerServicePrompt
    .pipe(model)
    .pipe(parser);
