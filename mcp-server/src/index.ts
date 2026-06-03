import { createMcpExpressApp } from "@modelcontextprotocol/sdk/server/express.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import * as z from "zod/v4";
import type { Request, Response } from "express";
import express from "express";
import path from "node:path";
import { networkInterfaces } from "node:os";
import { handleUpload } from "./tools/upload.js";
import { handleList } from "./tools/list.js";
// html_delete temporarily disabled to prevent accidental deletions
// import { handleDelete } from "./tools/delete.js";

const PORT = parseInt(process.env.PORT || "3100", 10);
const HOST = process.env.HOST || "0.0.0.0";

const app = createMcpExpressApp({ host: HOST });

const pagesDir = path.resolve(import.meta.dirname, "../public/pages");
app.use("/pages", express.static(pagesDir, { index: "index.html" }));

function buildServer(): McpServer {
  const server = new McpServer(
    { name: "agents-html-hub", version: "1.0.0" },
    { capabilities: { logging: {} } }
  );

  server.registerTool(
    "html_upload",
    {
      description:
        "Upload an HTML file to the team hub under your personal directory. " +
        "The file keeps its original name. " +
        "Multiple files in the same folder coexist — same filename overwrites the old one. " +
        "Example: folder='alex', file='report.html' → /pages/alex/report.html",
      inputSchema: {
        file_path: z
          .string()
          .describe("Absolute path to the HTML file or directory to upload"),
        folder: z
          .string()
          .describe(
            "Your personal directory for classification. " +
            "Use lowercase letters, numbers, and hyphens (e.g. 'alex', 'data-team'). " +
            "Multiple files can live in the same folder. Same filename = overwrite."
          ),
        title: z
          .string()
          .optional()
          .describe("Optional display name, defaults to folder name"),
        uploaded_by: z
          .string()
          .optional()
          .describe("Who is uploading (e.g. username or email)"),
      },
    },
    async ({ file_path, folder, title, uploaded_by }) => {
      const result = await handleUpload(file_path, folder, title, uploaded_by);
      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(result, null, 2),
          },
        ],
      };
    }
  );

  server.registerTool(
    "html_list",
    {
      description: "List all deployed HTML pages across all directories.",
      inputSchema: {},
    },
    async () => {
      const result = handleList();
      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(result, null, 2),
          },
        ],
      };
    }
  );

  // html_delete temporarily disabled to prevent accidental deletions
  // server.registerTool(
  //   "html_delete",
  //   {
  //     description: "Delete a deployed HTML file by its folder and filename.",
  //     inputSchema: {
  //       folder: z.string().describe("The directory name"),
  //       filename: z.string().describe("The filename to delete (e.g. 'report.html')"),
  //     },
  //   },
  //   async ({ folder, filename }) => {
  //     const result = handleDelete(folder, filename);
  //     return {
  //       content: [
  //         {
  //           type: "text" as const,
  //           text: JSON.stringify(result, null, 2),
  //         },
  //       ],
  //     };
  //   }
  // );

  return server;
}

app.post("/mcp", async (req: Request, res: Response) => {
  const server = buildServer();
  try {
    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: undefined,
    });
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
    res.on("close", () => {
      transport.close();
      server.close();
    });
  } catch (err) {
    console.error("[agents-html-hub] Error handling MCP request:", err);
    if (!res.headersSent) {
      res.status(500).json({
        jsonrpc: "2.0",
        error: { code: -32603, message: "Internal server error" },
        id: null,
      });
    }
  }
});

app.get("/mcp", (_req: Request, res: Response) => {
  res.writeHead(405).end(
    JSON.stringify({
      jsonrpc: "2.0",
      error: { code: -32000, message: "Method not allowed." },
      id: null,
    })
  );
});

app.delete("/mcp", (_req: Request, res: Response) => {
  res.writeHead(405).end(
    JSON.stringify({
      jsonrpc: "2.0",
      error: { code: -32000, message: "Method not allowed." },
      id: null,
    })
  );
});

app.get("/health", (_req: Request, res: Response) => {
  res.json({ status: "ok", name: "agents-html-hub", version: "1.0.0" });
});

app.listen(PORT, HOST, () => {
  console.log("[agents-html-hub] ======================================");
  console.log("[agents-html-hub]   Shared MCP Server + HTML Hub");
  console.log("[agents-html-hub]   Version: 1.0.0");
  console.log(`[agents-html-hub]   MCP:    POST http://<host>:${PORT}/mcp`);
  console.log(`[agents-html-hub]   Pages:  GET  http://<host>:${PORT}/pages/<folder>/<file>.html`);
  console.log(`[agents-html-hub]   Health: GET  http://<host>:${PORT}/health`);
  console.log("[agents-html-hub] ======================================");

  if (HOST === "0.0.0.0") {
    const interfaces = networkInterfaces();
    const addresses: string[] = [];
    for (const [, info] of Object.entries(interfaces)) {
      for (const addr of info || []) {
        if (addr.family === "IPv4" && !addr.internal) {
          addresses.push(addr.address);
        }
      }
    }
    if (addresses.length > 0) {
      console.log("[agents-html-hub] Network addresses:");
      for (const ip of addresses) {
        console.log(`[agents-html-hub]   http://${ip}:${PORT}/`);
      }
    } else {
      console.log(`[agents-html-hub]   http://localhost:${PORT}/`);
    }
  }
});
