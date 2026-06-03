# Agents HTML Hub — 架构方案

## 概述

构建一个 MCP (Model Context Protocol) Server，让 AI Agent 生成 HTML 后能一键部署到团队共享空间，并获取可访问链接分享给团队成员。

## 核心流程

```
Agent 生成 HTML 文件
  ↓
Agent 询问用户: "给这个页面起个名字？" (slug)
  ↓  用户输入: "q2-report"
Agent 调用 MCP tool: html_upload(file_path, slug: "q2-report")
  ↓
MCP Server 保存到 public/pages/q2-report/index.html
  ↓
返回 URL → Agent 呈现给用户
```

**覆盖机制**：如果用户再次用同一个 slug 上传，旧文件被覆盖。`overwritten: true`。

## 技术选型

| 层 | 技术 | 原因 |
|---|---|---|
| MCP Server | TypeScript + @modelcontextprotocol/sdk | 原生 MCP 协议支持，类型安全 |
| Transport | Streamable HTTP (POST /mcp) | 团队级 MCP 服务，HTTP 可远程访问 |
| 存储 | 本地文件系统 (`public/pages/`) | 零外部依赖，完全自控 |
| 静态服务 | Express static 中间件 | 同进程 Serve，简单可靠 |
| 元数据存储 | 本地 JSON 文件 (`~/.agents-html-hub/`) | 轻量，追踪部署历史 |

## 架构图

```
┌──────────────────────────────────────────────┐
│              AI Agent (Claude/等)              │
│  生成 HTML → 询问 slug → 调 MCP tool         │
└──────────────────┬───────────────────────────┘
                   │ MCP Protocol (Streamable HTTP)
                   │ POST http://192.168.1.100:3100/mcp
                   ▼
┌──────────────────────────────────────────────┐
│        agents-html-hub MCP Server             │
│  0.0.0.0:3100                                 │
│                                              │
│  MCP:  POST /mcp                             │
│  HTML: GET  /pages/<slug>/                   │
│  Health: GET /health                         │
│                                              │
│  public/pages/<slug>/index.html              │
└──────────────────────────────────────────────┘
```

## MCP Tools 设计

### html_upload

```
输入:
  file_path: string     — HTML 文件路径 (文件或目录)
  slug: string          — URL 路径名 (小写字母+数字+连字符)
  title?: string        — 可选，显示名称
  uploaded_by?: string  — 可选，上传者标识

内部流程:
  1. 验证 file_path 存在
  2. 校验 slug 合法性 (正则: /^[a-z0-9]+(-[a-z0-9]+)*$/)
  3. 检查 slug 是否已存在 → 存在则覆盖
  4. 复制文件到 public/pages/<slug>/
  5. 确保入口为 index.html
  6. 保存/更新元数据
  7. 返回 URL + overwritten 标记

输出:
  { slug, title, url, overwritten: boolean }
```

### html_list

```
输入: (无)
输出: { deployments: [{ slug, title, url, file_path, created_at, updated_at, uploaded_by }] }
```

### html_delete

```
输入: slug: string
内部流程: 删除 public/pages/<slug>/ 目录 + 元数据记录
输出: { success: true, deleted: { slug, title } }
```

## 与 Agent 的交互示例

```
Agent: 我生成了数据分析报告 report.html，要上传到团队空间吗？

用户: 上传，名字叫 q2-analysis

Agent: [调用 html_upload]
       → 已部署: http://192.168.1.100:3100/pages/q2-analysis/

用户再改: 数据更新了，重新上传，还用 q2-analysis

Agent: [调用 html_upload，same slug]
       → 已覆盖: http://192.168.1.100:3100/pages/q2-analysis/
```

## 文件结构

```
agents-html-hub/
├── mcp-server/
│   ├── package.json
│   ├── tsconfig.json
│   ├── src/
│   │   ├── index.ts           # MCP Server 入口 + Express static
│   │   ├── store.ts           # 本地 JSON 元数据存储
│   │   ├── types.ts           # 公共类型定义
│   │   └── tools/
│   │       ├── upload.ts      # html_upload 实现
│   │       ├── list.ts        # html_list 实现
│   │       └── delete.ts      # html_delete 实现
│   ├── public/pages/          # 已部署 HTML (gitignore)
│   └── data/                  # 运行时数据 (gitignore)
├── docs/
│   └── plan.md                # 本文件
└── README.md
```
