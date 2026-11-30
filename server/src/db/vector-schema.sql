
-- 极速购 AI 知识库向量表初始化脚本

-- 1. 确保 pgvector 扩展已经启用
CREATE EXTENSION IF NOT EXISTS vector;

-- 2. 创建知识库文档表
CREATE TABLE IF NOT EXISTS knowledge_documents (
    id BIGSERIAL PRIMARY KEY,

    -- 文档原始来源，例如：售后政策.md
    source TEXT NOT NULL,

    -- 文档切分后的文本内容
    content TEXT NOT NULL,

    -- 智谱 Embedding-3 生成的 2048 维向量
    embedding VECTOR(2048) NOT NULL,

    -- 文本块编号
    chunk_index INTEGER NOT NULL DEFAULT 0,

    -- 额外元数据
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,

    -- 文档创建时间
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. 为文档来源建立索引，方便按来源查询
CREATE INDEX IF NOT EXISTS idx_knowledge_documents_source
ON knowledge_documents(source);

-- 4. 创建 HNSW 向量索引
-- 注意：2048 维向量使用 halfvec 表达式索引
-- 查询时也必须使用 embedding::halfvec(2048) 进行距离计算
CREATE INDEX IF NOT EXISTS idx_knowledge_documents_embedding
ON knowledge_documents
USING hnsw (
    (embedding::halfvec(2048)) halfvec_cosine_ops
);
