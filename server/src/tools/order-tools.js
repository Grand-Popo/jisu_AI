
/**
 * 文件路径：server/src/tools/order-tools.js
 *
 * 作用：定义订单查询相关的 LangChain 工具。
 *
 * 主要功能：
 * 1. 根据订单编号查询订单详情
 * 2. 根据订单编号查询物流信息
 * 3. 根据用户编号查询用户的全部订单
 *
 * 兼容说明：
 * 当前项目使用 ReAct Agent。
 * ReAct 解析器传递给工具的参数通常是字符串，
 * 因此工具入口先接收 JSON 字符串，再解析和校验参数。
 */

// 引入 LangChain 的 tool 方法
import { tool } from '@langchain/core/tools';

// 引入 zod，用于参数校验
import { z } from 'zod';

// 引入模拟订单数据
import { mockOrders } from '../data/mock.js';

/**
 * 统一解析 ReAct Agent 传入的工具参数。
 *
 * ReAct Agent 可能传入 JSON 字符串：
 * '{"orderId":"ORD-001"}'
 *
 * 这里将字符串转换成对象，再交给 Zod 校验。
 *
 * @param {string|object} input - Agent 传入的参数
 * @param {object} schema - 对应工具的 Zod 参数结构
 * @returns {object} 校验通过后的参数对象
 */
const parseToolInput = (input, schema) => {
    try {
        // 如果已经是对象，直接使用；如果是字符串，则解析 JSON
        const parsedInput =
            typeof input === 'string'
                ? JSON.parse(input)
                : input;

        // 使用 Zod 校验参数
        return schema.parse(parsedInput);

    } catch (error) {
        // 输出详细错误，方便开发阶段排查
        console.error('订单工具参数解析失败：', error.message);

        throw new Error(`工具参数无效：${error.message}`);
    }
};

/**
 * 工具一：根据订单编号查询订单详情
 */
const orderInfoSchema = z.object({
    orderId: z.string().min(1, '订单编号不能为空'),
});

export const getOrderInfoTool = tool(
    async (input) => {
        // 解析并校验 Agent 传入的参数
        const { orderId } = parseToolInput(input, orderInfoSchema);

        // 根据订单编号查找订单
        const order = mockOrders.find(
            (item) => item.orderId === orderId
        );

        // 订单不存在
        if (!order) {
            return JSON.stringify({
                success: false,
                message: `没有找到订单 ${orderId}，请检查订单编号是否正确。`,
            });
        }

        // 返回订单详情
        return JSON.stringify({
            success: true,
            data: order,
        });
    },
    {
        name: 'getOrderInfo',

        description:
            '根据订单编号查询订单详情，包括订单状态、商品名称、金额和下单时间。输入必须是 JSON 字符串，包含 orderId 字段，例如 {"orderId":"ORD-001"}。',

        // ReAct Agent 传入的是字符串，因此入口使用 z.string()
        schema: z.string().describe('订单查询参数 JSON 字符串'),
    }
);

/**
 * 工具二：根据订单编号查询物流信息
 */
const logisticsSchema = z.object({
    orderId: z.string().min(1, '订单编号不能为空'),
});

export const getLogisticsTool = tool(
    async (input) => {
        // 解析并校验参数
        const { orderId } = parseToolInput(input, logisticsSchema);

        // 查找订单
        const order = mockOrders.find(
            (item) => item.orderId === orderId
        );

        // 订单不存在
        if (!order) {
            return JSON.stringify({
                success: false,
                message: `没有找到订单 ${orderId}。`,
            });
        }

        // 订单没有物流信息
        if (!order.logistics) {
            return JSON.stringify({
                success: false,
                message: `订单 ${orderId} 当前没有物流信息，可能尚未发货。`,
            });
        }

        // 返回物流信息
        return JSON.stringify({
            success: true,
            data: {
                orderId: order.orderId,
                logistics: order.logistics,
            },
        });
    },
    {
        name: 'getLogistics',

        description:
            '根据订单编号查询物流信息，包括物流公司、快递单号和当前物流状态。输入 JSON 字符串，包含 orderId 字段。',

        schema: z.string().describe('物流查询参数 JSON 字符串'),
    }
);

/**
 * 工具三：根据用户编号查询用户的全部订单
 */
const userOrdersSchema = z.object({
    userId: z.string().optional(),
});

export const getUserOrdersTool = tool(
    async (input) => {
        // 解析并校验参数
        const { userId } = parseToolInput(input, userOrdersSchema);

        // 没有传入用户编号时，使用默认测试用户
        const targetUserId = userId || 'U-100';

        // 查询用户全部订单
        const orders = mockOrders.filter(
            (item) => item.userId === targetUserId
        );

        // 用户没有订单
        if (orders.length === 0) {
            return JSON.stringify({
                success: true,
                message: `用户 ${targetUserId} 暂无订单。`,
                data: [],
            });
        }

        // 返回订单列表
        return JSON.stringify({
            success: true,
            data: orders,
        });
    },
    {
        name: 'getUserOrders',

        description:
            '根据用户编号查询该用户的全部订单。输入 JSON 字符串，包含 userId 字段。如果没有提供用户编号，则默认查询测试用户 U-100。',

        schema: z.string().describe('用户订单查询参数 JSON 字符串'),
    }
);

/**
 * 导出全部订单工具
 *
 * Agent 会使用这个数组注册和调用工具。
 */
export const orderTools = [
    getOrderInfoTool,
    getLogisticsTool,
    getUserOrdersTool,
];
