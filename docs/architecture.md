# 极速购 AI Agent 项目架构

## 1. 整体架构

```mermaid
flowchart TB
    User["用户"]

    subgraph Frontend["前端层：Vue 3"]
        UI["聊天界面"]
        Composable["useChat Composable"]
        UI --> Composable
    end

    subgraph Backend["后端层：Node.js + Express"]
        API["API 路由"]

        subgraph LangChain["LangChain 业务处理"]
            Basic["基础对话 Chain"]
            Order["订单查询 Agent"]
            RAG["RAG 知识库 Chain"]
        end

        subgraph LangGraph["LangGraph 智能中枢"]
            Router["意图识别"]
            BasicNode["基础对话节点"]
            OrderNode["订单查询节点"]
            RAGNode["知识库问答节点"]

            Router --> BasicNode
            Router --> OrderNode
            Router --> RAGNode
        end

        API --> Basic
        API --> Order
        API --> RAG
        API --> Router
        BasicNode --> Basic
        OrderNode --> Order
        RAGNode --> RAG
    end

    subgraph Model["模型服务"]
        DeepSeek["DeepSeek 大语言模型"]
        Zhipu["智谱 Embedding-3"]
    end

    subgraph Data["数据层"]
        Mock["模拟订单数据"]
        PostgreSQL["PostgreSQL + pgvector"]
        Splitter["文本切分器"]
    end

    User --> UI
    Composable --> API

    Basic --> DeepSeek
    Order --> DeepSeek
    Order --> Mock
    RAG --> DeepSeek
    RAG --> PostgreSQL

    Splitter --> Zhipu
    Zhipu --> PostgreSQL
```

## 2. 核心模块说明

| 模块 | 主要职责 | 核心技术 |
|---|---|---|
| 基础对话 | 接收用户消息并生成回复 | ChatPromptTemplate、LCEL |
| 订单 Agent | 根据用户需求调用订单工具 | ReAct、Function Calling、AgentExecutor |
| RAG 知识库 | 检索知识片段并结合上下文回答 | Embedding、pgvector、LCEL |
| 智能中枢 | 识别用户意图并分配处理节点 | LangGraph、StateGraph |
| 前端聊天 | 消息交互、流式接收和停止生成 | Vue 3、SSE、AbortController |

## 3. 主要请求流程

### 基础对话

用户消息 → `/api/chat/stream` → Basic Chat Chain → DeepSeek → SSE 返回前端。

### 订单查询

用户消息 → `/api/agent/stream` → Customer Agent → 订单工具 → 返回订单或物流信息。

### 知识库问答

用户问题 → `/api/rag/ask` → Embedding 向量化 → pgvector 相似度检索 → 组织上下文 → DeepSeek 生成答案。

### 智能中枢

用户消息 → `/api/agent/hub/stream` → LangGraph 意图识别 → basic / order / rag 节点 → 返回处理结果。

## 4. 数据流说明

知识库数据入库：

原始文本 → RecursiveCharacterTextSplitter → 文本分块 → 智谱 Embedding-3 → 2048 维向量 → PostgreSQL + pgvector。

知识库检索：

用户问题 → 智谱 Embedding-3 → 问题向量 → pgvector 相似度检索 → 返回相关文本 → RAG Prompt → DeepSeek。

## 5. 设计说明

- 前端通过 HTTP 请求与后端通信，基础对话和 Agent 接口使用 SSE 返回结果。
- 订单数据目前使用模拟数据，订单查询工具负责读取和组织订单信息。
- RAG 使用 PostgreSQL 和 pgvector 保存知识文本及其向量。
- LangGraph 负责意图路由，具体业务仍由对应的 Chain 或 Agent 处理。
- API Key 和数据库密码只保存在本地 `.env` 文件中，不应提交到 Git 仓库。