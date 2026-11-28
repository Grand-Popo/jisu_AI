
/**
 * 文件路径：server/src/data/mock.js
 *
 * 作用：存放极速购 AI 客服系统的模拟订单数据。
 *
 * 注意：
 * 当前使用模拟数据进行开发和测试，不连接真实订单数据库。
 * 后续 Agent 将通过工具函数读取这里的数据。
 */

// 模拟订单列表
export const mockOrders = [
    {
        // 订单编号
        orderId: 'ORD-001',

        // 用户编号：当前课程测试用户
        userId: 'U-100',

        // 订单状态：已发货
        status: '已发货',

        // 商品名称
        productName: '蓝牙耳机 X1 Pro',

        // 订单金额
        amount: 299,

        // 下单时间
        createTime: '2026-11-20 10:30:00',

        // 物流信息
        logistics: {
            company: '顺丰速运',
            trackingNumber: 'SF1234567890',
            status: '运输中，预计明天送达',
        },
    },
    {
        orderId: 'ORD-002',
        userId: 'U-100',
        status: '待付款',
        productName: '机械键盘 K200',
        amount: 199,
        createTime: '2026-11-25 14:20:00',

        // 待付款订单尚未产生物流信息
        logistics: null,
    },
    {
        orderId: 'ORD-003',
        userId: 'U-100',
        status: '已完成',
        productName: 'iPhone 手机壳',
        amount: 39,
        createTime: '2026-11-18 09:15:00',

        // 已完成订单保留物流信息，方便后续测试
        logistics: {
            company: '中通快递',
            trackingNumber: 'ZT9876543210',
            status: '已签收',
        },
    },
];
