
/**
 * 文件路径：server/src/routes/rag.js
 *
 * RAG 知识库问答接口
 */

import express from "express";

// 引入 RAG 问答方法
import { askRag } from "../chains/rag-chain.js";

const router = express.Router();

/**
 * POST /api/rag/ask
 *
 * 请求体：
 * {
 *   "question": "商品有质量问题，我应该怎么办？"
 * }
 */
router.post("/ask", async (req, res) => {
    try {
        // 获取用户问题
        const { question } = req.body || {};

        // 校验问题类型
        if (typeof question !== "string" || !question.trim()) {
            return res.status(400).json({
                success: false,
                message: "请输入有效的问题",
            });
        }

        // 限制输入长度，避免超长请求
        if (question.trim().length > 1000) {
            return res.status(400).json({
                success: false,
                message: "问题长度不能超过1000个字符",
            });
        }

        // 调用 RAG 问答链
        const answer = await askRag(question.trim());

        // 返回问答结果
        return res.status(200).json({
            success: true,
            answer,
        });
    } catch (error) {
        // 服务端记录详细错误，避免向客户端泄露内部信息
        console.error("RAG 问答接口异常：", error.message);

        return res.status(500).json({
            success: false,
            message: "知识库问答服务暂时不可用，请稍后重试",
        });
    }
});

export default router;
