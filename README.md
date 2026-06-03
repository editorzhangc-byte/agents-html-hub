# Agents HTML Hub

Agent 生成 HTML → 一键上传到团队共享空间 → 自动生成分享链接。

基于 MCP (Model Context Protocol)，AI Agent 原生集成。Docker / npm 两种部署方式。

## 快速开始（推荐：Docker）

```bash
git clone <本仓库>
cd agents-html-hub
docker compose up -d --build
```

一行命令，启动即用。默认监听 `0.0.0.0:3100`。

## 架构

```
AI Agent (Claude / OpenCode / ...)
    │  MCP Protocol (POST /mcp)
    ▼
agents-html-hub MCP Server  ◄── 团队成员 A 的 Agent 连接
    │ 0.0.0.0:3100             团队成员 B 的 Agent 连接
    │                          团队成员 C 的 Agent 连接
    │ MCP: POST /mcp
    │ HTML: GET /pages/<folder>/
    ▼
public/pages/                ◄── 查看者直接浏览器打开 URL
    ├── alex/index.html         http://192.168.1.100:3100/pages/alex/
    ├── data-team/index.html
    └── ...
```

- **部署者**：AI Agent 通过 MCP 调用 `html_upload` 工具
- **查看者**：收到 URL 后浏览器直接打开
- **覆盖机制**：相同 folder + 相同 filename 再次上传会覆盖旧版本；不同 filename 可在同一 folder 下共存

## 部署

### 方式一：Docker Compose（推荐）

```bash
git clone <本仓库>
cd agents-html-hub
docker compose up -d --build
```

- HTML 文件持久化在 Docker volume `hub_pages`
- 部署记录持久化在 Docker volume `hub_data`
- Agent 通过 `shared_uploads/` 目录传递 HTML 文件给容器：
  - 将 HTML 写入 `agents-html-hub/shared_uploads/` 目录
  - `html_upload` 的 `file_path` 填写容器内路径 `/tmp/upload/your-file.html`
- 重启自动恢复（`restart: unless-stopped`）

管理命令：
```bash
docker compose logs -f          # 查看日志
docker compose down             # 停止
docker compose up -d --build    # 更新后重启
```

自定义端口：
```yaml
# docker-compose.yml
services:
  agents-html-hub:
    ports:
      - "8080:3100"   # 改为 8080 端口
```

### 方式二：npm 手动部署

```bash
cd mcp-server
npm install
npm run build
npm start
```

可选环境变量：

| 变量 | 默认值 | 说明 |
|------|--------|------|
| `PORT` | `3100` | 监听端口 |
| `HOST` | `0.0.0.0` | 绑定地址（`127.0.0.1` 仅本机） |
| `DATA_DIR` | `~/.agents-html-hub` | 部署记录存储目录 |

启动后输出：
```
[agents-html-hub] ======================================
[agents-html-hub]   Shared MCP Server + HTML Hub
[agents-html-hub]   Version: 1.0.0
[agents-html-hub]   MCP:    POST http://<host>:3100/mcp
[agents-html-hub]   Pages:  GET  http://<host>:3100/pages/<folder>/
[agents-html-hub]   Health: GET  http://<host>:3100/health
[agents-html-hub] ======================================
[agents-html-hub] Network addresses:
[agents-html-hub]   http://192.168.1.100:3100/
```

### 第三步：团队成员连接 MCP

不同 Agent 的 MCP 配置方式不同，选择你使用的 AI 客户端，按对应步骤操作。

> **通用地址**：将下文中的 `<HOST>` 替换为部署机器的实际 IP（如 `192.168.1.100`），端口默认 `3100`。
>
> 跨网络访问需要配置 VPN 或 SSH 隧道，按公司网络策略来。

---

#### Claude Desktop（推荐）

编辑 Claude Desktop 配置文件：

- **macOS**: `~/Library/Application Support/Claude/claude_desktop_config.json`
- **Windows**: `%APPDATA%\Claude\claude_desktop_config.json`
- **Linux**: `~/.config/Claude/claude_desktop_config.json`

```json
{
  "mcpServers": {
    "agents-html-hub": {
      "command": "npx",
      "args": [
        "-y",
        "mcp-remote",
        "http://<HOST>:3100/mcp"
      ]
    }
  }
}
```

如果上述 `npx mcp-remote` 方式不可用，也可以用 `@anthropic/mcp-server-remote`：

```json
{
  "mcpServers": {
    "agents-html-hub": {
      "command": "npx",
      "args": ["-y", "@anthropic/mcp-server-remote", "http://<HOST>:3100/mcp"]
    }
  }
}
```

> Claude Desktop 的 `mcpServers` 配置**不直接支持 remote URL**，需要通过 `npx mcp-remote` 或 `@anthropic/mcp-server-remote` 做 HTTP-to-stdio 代理。
>
> 如果部署在本地（服务跑在 `localhost:3100`），可省略远程代理，直接用 `http://localhost:3100/mcp`。

---

#### OpenCode

编辑 OpenCode 配置文件 `~/.config/opencode/opencode.jsonc`：

```jsonc
{
  "mcp": {
    "agents-html-hub": {
      "type": "remote",
      "url": "http://<HOST>:3100/mcp",
      "enabled": true
    }
  }
}
```

如果你同时使用公司 Jira MCP，可以叠加：

```jsonc
{
  "mcp": {
    "jira": { /* ... */ },
    "agents-html-hub": {
      "type": "remote",
      "url": "http://<HOST>:3100/mcp",
      "enabled": true
    }
  }
}
```

> OpenCode 原生支持 `type: "remote"`，无需中间代理工具。

---

#### Cursor

编辑 Cursor 的 MCP 配置文件（通过 Cursor Settings → Features → MCP → Add new MCP server）：

```json
{
  "mcpServers": {
    "agents-html-hub": {
      "url": "http://<HOST>:3100/mcp"
    }
  }
}
```

或者直接编辑配置文件（路径因平台而异，通常在 `~/.cursor/mcp.json`）：

```json
{
  "mcpServers": {
    "agents-html-hub": {
      "url": "http://<HOST>:3100/mcp"
    }
  }
}
```

> Cursor 支持 HTTP/SSE 类型的远程 MCP，直接填写 URL 即可。

---

#### VS Code / GitHub Copilot

VS Code 中通过 GitHub Copilot 使用 MCP。编辑 `~/.vscode/mcp.json`：

```json
{
  "servers": {
    "agents-html-hub": {
      "type": "url",
      "url": "http://<HOST>:3100/mcp"
    }
  }
}
```

---

#### Windsurf

编辑 `~/.codeium/windsurf/mcp.json`：

```json
{
  "mcpServers": {
    "agents-html-hub": {
      "url": "http://<HOST>:3100/mcp"
    }
  }
}
```

---

#### Continue.dev（VS Code / JetBrains 插件）

编辑 Continue 配置（`config.json` 或 `config.ts`），在 `experimental.mcpServers` 中添加：

```json
{
  "experimental": {
    "mcpServers": {
      "agents-html-hub": {
        "url": "http://<HOST>:3100/mcp"
      }
    }
  }
}
```

---

#### 验证连接

配置完成后，在你的 Agent 对话中输入类似以下指令验证：

> "列出 agents-html-hub MCP 有哪些工具"

如果 Agent 能返回 `html_upload`、`html_list`、`html_delete` 三个工具，说明连接成功。也可以直接让 Agent 调用 `html_list` 查看已部署页面。

### 长期运行

使用 `pm2` 或 `systemd` 保持进程常驻：

**pm2:**
```bash
npm install -g pm2
pm2 start dist/index.js --name agents-html-hub
pm2 save
pm2 startup
```

**systemd:**
```ini
[Unit]
Description=Agents HTML Hub MCP Server
After=network.target

[Service]
Type=simple
User=<your-user>
WorkingDirectory=/path/to/agents-html-hub/mcp-server
ExecStart=/usr/bin/node dist/index.js
Restart=on-failure

[Install]
WantedBy=multi-user.target
```

## MCP Tools

### html_upload

上传 HTML 到你的个人目录。同一目录名重复使用会覆盖旧版。

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `file_path` | string | ✓ | HTML 文件或目录的绝对路径 |
| `folder` | string | ✓ | 目录名（`alex`、`data-team` 等，小写字母+数字+连字符） |
| `title` | string | | 显示名称，默认取 folder 名 |
| `uploaded_by` | string | | 上传者标识，便于追溯 |

返回：
```json
{
  "folder": "alex",
  "title": "Q2 数据分析",
  "url": "/pages/alex/",
  "overwritten": false
}
```

### html_list

列出所有已部署页面。

### html_delete

删除指定目录的页面及文件。

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `folder` | string | ✓ | 要删除的目录名 |
| `filename` | string | ✓ | 要删除的文件名（如 `report.html`） |

## 与 Agent 的交互示例

```
Agent: 我生成了数据分析报告 report.html，要上传到团队空间吗？

用户: 上传，归档到 alex

Agent: [调用 html_upload(file_path="/tmp/report.html", folder="alex", uploaded_by="zhangsan")]
       → 已部署: http://192.168.1.100:3100/pages/alex/

用户再改: 数据更新了，重新上传，还用 alex

Agent: [调用 html_upload，same folder]
       → 已覆盖: http://192.168.1.100:3100/pages/alex/
```

## 项目结构

```
agents-html-hub/
├── docker-compose.yml       # Docker 一键部署
├── mcp-server/
│   ├── Dockerfile
│   ├── .dockerignore
│   ├── src/
│   │   ├── index.ts         # MCP Server + Express static
│   │   ├── store.ts         # 本地 JSON 部署记录
│   │   ├── types.ts         # 类型定义
│   │   └── tools/
│   │       ├── upload.ts    # html_upload 逻辑
│   │       ├── list.ts      # html_list 逻辑
│   │       └── delete.ts    # html_delete 逻辑
│   ├── public/pages/        # 已部署 HTML (gitignore)
│   └── dist/                # 编译产物
└── README.md
```

## 安全说明

- 服务绑定 `0.0.0.0`，建议部署在内网或 VPN 可及范围内
- Docker 部署时 HTML 和数据通过 volume 持久化，销毁容器不丢数据
- 如需访问控制，可通过公司网络策略（防火墙/VPN）限制访问
- 建议定期清理过期页面（`html_list` 查看，`html_delete` 删除）
