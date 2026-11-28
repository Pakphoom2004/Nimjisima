import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

const projectRoot = fileURLToPath(new URL("../../../", import.meta.url));

type ServerConfig = {
  enabled?: boolean;
  transport: "stdio" | "http";
  command?: string;
  args?: string[];
  cwd?: string;
  env?: Record<string, string>;
  url?: string;
  headers?: Record<string, string>;
};

type ConnectedServer = {
  client: Client;
  status: "connected" | "failed";
  error?: string;
  tools: Array<{ name: string; description?: string; inputSchema: Record<string, unknown> }>;
};

export class McpRegistry {
  private readonly servers = new Map<string, ConnectedServer>();
  private readonly toolOwners = new Map<string, { serverName: string; toolName: string }>();

  async connectAll() {
    const configPath = path.join(projectRoot, "mcp.config.json");
    const configuration = JSON.parse(await readFile(configPath, "utf8")) as { servers: Record<string, ServerConfig> };

    await Promise.all(Object.entries(configuration.servers).map(async ([name, config]) => {
      if (config.enabled === false) return;
      const client = new Client({ name: "stock-agent-api", version: "0.1.0" });
      try {
        const transport = this.createTransport(config);
        await client.connect(transport);
        const listed = await client.listTools();
        const tools = listed.tools.map((tool) => ({
          name: tool.name,
          description: tool.description,
          inputSchema: tool.inputSchema as Record<string, unknown>
        }));
        this.servers.set(name, { client, status: "connected", tools });
        for (const tool of tools) this.toolOwners.set(`${name}__${tool.name}`, { serverName: name, toolName: tool.name });
      } catch (error) {
        this.servers.set(name, { client, status: "failed", error: this.readableError(error), tools: [] });
        console.error(JSON.stringify({ level: "error", event: "mcp_connect_failed", server: name, error: this.readableError(error) }));
      }
    }));
  }

  listTools() {
    return [...this.servers.entries()].flatMap(([serverName, server]) => server.tools.map((tool) => ({
      name: `${serverName}__${tool.name}`,
      description: tool.description ?? `${tool.name} via ${serverName}`,
      input_schema: tool.inputSchema
    })));
  }

  async callTool(fullName: string, input: unknown, timeoutMs = 15_000) {
    const owner = this.toolOwners.get(fullName);
    if (!owner) throw new Error(`ไม่พบ MCP tool ${fullName} หรือ server ยังไม่เชื่อมต่อ`);
    const server = this.servers.get(owner.serverName);
    if (!server || server.status !== "connected") throw new Error(`MCP server ${owner.serverName} ไม่พร้อมใช้งาน`);

    const startedAt = Date.now();
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const response = await Promise.race([
        server.client.callTool({ name: owner.toolName, arguments: input as Record<string, unknown> }),
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => reject(new Error(`หมดเวลารอ tool ${fullName} หลัง ${timeoutMs / 1000} วินาที`)), timeoutMs);
        })
      ]) as { isError?: boolean; content?: Array<{ type: string; text?: string }> };
      if (response.isError) {
        const message = (response.content ?? []).filter((item) => item.type === "text").map((item) => item.text ?? "").join("\n");
        throw new Error(message || `MCP tool ${fullName} ทำงานไม่สำเร็จ`);
      }
      const content = (response.content ?? []).filter((item) => item.type === "text").map((item) => item.text ?? "");
      const result = content.length === 1 ? this.parseText(content[0]!) : content;
      console.info(JSON.stringify({ level: "info", event: "mcp_tool_call", name: fullName, input, durationMs: Date.now() - startedAt, status: "success" }));
      return result;
    } catch (error) {
      console.warn(JSON.stringify({ level: "warn", event: "mcp_tool_call", name: fullName, input, durationMs: Date.now() - startedAt, status: "error", error: this.readableError(error) }));
      throw error;
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  status() {
    return [...this.servers.entries()].map(([name, server]) => ({ name, status: server.status, toolCount: server.tools.length, error: server.error }));
  }

  async close() {
    await Promise.all([...this.servers.values()].map(({ client }) => client.close().catch(() => undefined)));
  }

  private createTransport(config: ServerConfig) {
    if (config.transport === "stdio") {
      if (!config.command) throw new Error("stdio server ต้องกำหนด command ใน mcp.config.json");
      const env = Object.fromEntries(Object.entries(config.env ?? {}).map(([key, value]) => [key, this.expandEnvironment(value)]));
      return new StdioClientTransport({
        command: config.command,
        args: config.args ?? [],
        cwd: path.resolve(projectRoot, config.cwd ?? "."),
        env: Object.fromEntries(Object.entries({ ...process.env, ...env }).filter((entry): entry is [string, string] => typeof entry[1] === "string"))
      });
    }
    if (!config.url) throw new Error("HTTP server ต้องกำหนด url ใน mcp.config.json");
    const headers = Object.fromEntries(Object.entries(config.headers ?? {}).map(([key, value]) => [key, this.expandEnvironment(value)]));
    return new StreamableHTTPClientTransport(new URL(config.url), { requestInit: { headers } });
  }

  private expandEnvironment(value: string) {
    return value.replace(/\$\{([A-Z0-9_]+)\}/g, (_, key: string) => process.env[key] ?? "");
  }

  private parseText(value: string) {
    try { return JSON.parse(value) as unknown; } catch { return value; }
  }

  private readableError(error: unknown) {
    return error instanceof Error ? error.message : "เกิดข้อผิดพลาดที่ไม่ทราบสาเหตุ";
  }
}