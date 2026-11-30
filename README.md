# 极速购 AI Agent 智能客服系统

一个基于 **Vue 3 + Node.js + LangChain.js + LangGraph** 构建的 AI 智能客服实战项目。

这个项目主要围绕电商客服场景展开，从最基础的 AI 对话开始，逐步实现订单查询、知识库问答以及多 Agent 智能路由。通过这个项目实践大语言模型接入、Prompt 设计、Tool Calling、RAG 检索增强生成和 LangGraph 工作流编排。

## 项目功能

目前项目已经实现以下功能：

### 1. 基础 AI 对话

- 接入 DeepSeek 大语言模型。
- 使用 LangChain.js 组织 Prompt 和对话链。
- 支持 SSE（Server-Sent Events）流式响应。
- 前端封装 Vue Composable 管理聊天状态。
- 支持停止当前生成请求。

### 2. 订单查询 Agent

- 基于 LangChain Tool 实现订单查询工具。
- 使用 Zod 定义工具参数结构。
- 基于 ReAct Agent 实现工具调用与任务执行。
- 支持查询订单详情、物流信息和用户订单列表。
- 在前端展示 Agent 执行过程。

### 3. RAG 知识库问答

- 使用智谱 AI Embedding 模型生成文本向量。
- 使用 RecursiveCharacterTextSplitter 对文本进行切分。
- 使用 PostgreSQL + pgvector 存储和检索向量。
- 基于向量相似度检索相关知识。
- 使用 LCEL 组合检索链和大语言模型，实现知识库问答。

### 4. 多 Agent 智能中枢

- 使用 LangGraph 构建智能客服工作流。
- 通过意图识别判断用户需求。
- 根据识别结果路由到不同处理节点。
- 支持基础对话、订单查询和知识库问答。
- 统一管理工作流状态和最终回答。

## 技术栈

| 模块 | 技术 |
| --- | --- |
| 前端 | Vue 3、Vue Router、Vite |
| 后端 | Node.js、Express |
| 大语言模型 | DeepSeek API |
| AI 应用开发 | LangChain.js |
| Agent 工作流 | LangGraph |
| 工具参数校验 | Zod |
| 向量模型 | 智谱 AI Embedding |
| 数据库 | PostgreSQL |
| 向量检索 | pgvector |
| 通信方式 | HTTP、SSE |

## 项目结构

```text
JisuGou_AI/
├── client/                       # Vue 3 前端项目
│   └── src/
│       ├── components/           # 聊天相关组件
│       ├── composables/          # 聊天逻辑封装
│       ├── router/               # 路由配置
│       └── views/                # 页面视图
│
├── server/                       # Node.js 后端项目
│   └── src/
│       ├── agents/               # Agent 实现
│       ├── chains/               # 基础对话链、RAG 链
│       ├── data/                 # 模拟业务数据
│       ├── db/                   # PostgreSQL、向量存储与检索
│       ├── graphs/               # LangGraph 工作流
│       ├── models/               # 大语言模型、Embedding 配置
│       ├── prompts/              # Prompt 模板
│       ├── routes/               # API 路由
│       ├── scripts/              # 模块测试脚本
│       ├── tools/                # Agent 工具
│       ├── utils/                # 文档切分等工具
│       └── index.js              # 后端入口
│
└── README.md
```

## 环境要求

运行项目之前，请准备以下环境：

- Node.js
- pnpm
- Docker Desktop
- PostgreSQL + pgvector
- DeepSeek API Key
- 智谱 AI API Key

## 环境变量配置

后端需要配置 DeepSeek 大语言模型、智谱 Embedding 和 PostgreSQL 数据库连接信息。

### 1. 创建环境变量文件

在项目根目录执行：

```powershell
Copy-Item server/.env.example server/.env
```

### 2. 填写自己的配置

打开 `server/.env`，填写自己的 API Key 和数据库连接信息。

主要配置项：

| 变量 | 说明 |
|---|---|
| `DEEPSEEK_API_KEY` | DeepSeek API Key |
| `DEEPSEEK_BASE_URL` | DeepSeek API 地址 |
| `MODEL_NAME` | 大语言模型名称，默认 `deepseek-chat` |
| `EMBEDDING_MODEL` | 智谱 Embedding 模型，使用 `embedding-3` |
| `ZHIPU_API_KEY` | 智谱 AI API Key |
| `PORT` | 后端服务端口，默认 `3000` |
| `PG_HOST` | PostgreSQL 地址 |
| `PG_PORT` | PostgreSQL 映射端口，默认 `5433` |
| `PG_USER` | PostgreSQL 用户名 |
| `PG_PASSWORD` | PostgreSQL 数据库密码 |
| `PG_DATABASE` | PostgreSQL 数据库名称 |

注意：

- `.env` 只保存在本地，不要提交到 GitHub。
- API Key 和数据库密码属于敏感信息，不要公开。
- `server/.env.example` 仅用于提供配置模板，不包含真实密钥。

## 项目启动

### 1. 安装后端依赖

```powershell
cd server
pnpm install
```

### 2. 安装前端依赖

打开另一个终端，在项目根目录执行：

```powershell
cd client
pnpm install
```

### 3. 启动 PostgreSQL + pgvector

项目使用 Docker 运行 PostgreSQL + pgvector。

首次启动时，在 PowerShell 中执行：

```powershell
docker run -d --name pgvector-jisu `
  -e POSTGRES_USER=postgres `
  -e POSTGRES_PASSWORD=your_database_password `
  -e POSTGRES_DB=jisu_ai `
  -p 5433:5432 `
  -v pgvector-jisu-data:/var/lib/postgresql/data `
  pgvector/pgvector:pg16
```

将 `your_database_password` 替换为自己的数据库密码，并确保与 `server/.env` 中的 `PG_PASSWORD` 完全一致。

首次创建数据库后，启用 pgvector 扩展：

```powershell
docker exec -it pgvector-jisu psql -U postgres -d jisu_ai -c "CREATE EXTENSION IF NOT EXISTS vector;"
```

如果容器已经创建，不需要重复执行 `docker run`。可以使用以下命令检查容器：

```powershell
docker ps -a --filter "name=pgvector-jisu"
```

如果容器已经存在但处于停止状态，可以启动：

```powershell
docker start pgvector-jisu
```

生产环境不要使用示例密码，应使用安全的独立密码，并做好数据库访问控制。

### 4. 初始化向量表

根据 `server/src/db/vector-schema.sql` 中的 SQL 初始化知识库表和索引。

项目使用 2048 维 Embedding。创建 HNSW 索引时，需要使用与项目向量检索实现匹配的 halfvec 表达式索引。

在项目根目录打开 PowerShell，执行以下命令：

```powershell
cmd /c "docker exec -i pgvector-jisu psql -U postgres -d jisu_ai < server\src\db\vector-schema.sql"
```

命令执行成功后，可以检查数据表是否创建：

```powershell
docker exec -it pgvector-jisu psql -U postgres -d jisu_ai -c "\dt"
```

检查向量索引：

```powershell
docker exec -it pgvector-jisu psql -U postgres -d jisu_ai -c "\di"
```

注意：以上命令假设 Docker 容器名称为 `pgvector-jisu`，数据库名称为 `jisu_ai`。如果使用了其他名称，请相应调整。

### 5. 启动后端

进入 `server` 目录：

```powershell
pnpm dev
```

后端默认监听：

```text
http://localhost:3000
```

### 6. 启动前端

打开另一个终端，进入 `client` 目录：

```powershell
pnpm dev
```

根据 Vite 输出的本地地址打开前端页面。

## 功能测试

项目后端提供了多个模块测试脚本，可以在 `server` 目录下运行：

```powershell
node src/scripts/test-intent-router.js
node src/scripts/test-customer-graph.js
node src/scripts/test-rag-chain.js
node src/scripts/test-vector-search.js
node src/scripts/test-vector-store.js
```

这些脚本分别用于验证意图识别、多 Agent 工作流、RAG 链、向量检索和向量入库。

## 项目说明

这是一个用于学习和实践 AI Agent 应用开发的项目。

目前订单数据采用模拟数据，知识库内容也需要根据实际业务资料进行维护。项目重点在于实践大语言模型调用、工具使用、向量检索和多 Agent 工作流编排。

后续可以继续围绕真实业务数据接入、权限控制、日志监控和部署等方向完善。

## License

本项目目前用于个人学习与技术实践。
