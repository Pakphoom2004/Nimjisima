import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import { rateLimit } from "express-rate-limit";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import { WebSocket, WebSocketServer } from "ws";
import { z } from "zod";
import { runAgent } from "./agent.js";
import { McpRegistry } from "./mcp-registry.js";

const projectRoot = fileURLToPath(new URL("../../../", import.meta.url));
dotenv.config({ path: `${projectRoot}.env` });

const app = express();
const httpServer = createServer(app);
const sockets = new WebSocketServer({ server: httpServer, path: "/ws/prices" });
const registry = new McpRegistry();
const defaultWatchlist = ["NVDA", "AAPL", "MSFT", "AMD", "TSLA"];
const symbolSchema = z.string().trim().min(1).max(16).regex(/^[A-Za-z0-9.^=-]+$/);
const chatSchema = z.object({ message: z.string().trim().min(1).max(4000), symbol: symbolSchema.optional() });

app.use(cors({ origin: process.env.WEB_ORIGIN || "http://localhost:5173" }));
app.use(express.json({ limit: "32kb" }));
app.use("/api", rateLimit({ windowMs: 60_000, limit: 60, standardHeaders: "draft-7", legacyHeaders: false }));

function sendEvent(response: express.Response, event: Record<string, unknown>) {
  response.write(`data: ${JSON.stringify(event)}\n\n`);
}

async function callStockTool(name: string, input: unknown) {
  return registry.callTool(`stock-data__${name}`, input);
}

app.get("/api/health", (_request, response) => response.json({ status: "ok", mode: process.env.ANTHROPIC_API_KEY ? "anthropic" : "mock" }));
app.get("/api/status", (_request, response) => response.json({
  mode: process.env.ANTHROPIC_API_KEY ? "anthropic" : "mock",
  dataMode: process.env.DATA_MODE || "mock",
  servers: registry.status()
}));

app.get("/api/watchlist", async (request, response) => {
  const parsedSymbols = z.array(symbolSchema).max(12).safeParse(typeof request.query.symbols === "string" ? request.query.symbols.split(",") : defaultWatchlist);
  if (!parsedSymbols.success) return response.status(400).json({ error: "รายการ ticker ไม่ถูกต้อง" });
  try {
    const quotes = await Promise.all(parsedSymbols.data.map((symbol) => callStockTool("get_quote", { symbol })));
    return response.json({ quotes, source: "mock", updatedAt: new Date().toISOString() });
  } catch (error) {
    return response.status(503).json({ error: error instanceof Error ? error.message : "ดึง watchlist ไม่สำเร็จ" });
  }
});

app.get("/api/quote/:symbol", async (request, response) => {
  const parsed = symbolSchema.safeParse(request.params.symbol);
  if (!parsed.success) return response.status(400).json({ error: "Ticker ไม่ถูกต้อง" });
  try { return response.json(await callStockTool("get_quote", { symbol: parsed.data })); }
  catch (error) { return response.status(503).json({ error: error instanceof Error ? error.message : "ดึงราคาไม่สำเร็จ" }); }
});

app.get("/api/search", async (request, response) => {
  const query = z.string().trim().min(1).max(80).safeParse(request.query.q);
  if (!query.success) return response.status(400).json({ error: "กรุณาพิมพ์ชื่อบริษัทหรือ ticker เพื่อค้นหา" });
  try { return response.json(await callStockTool("search_symbol", { query: query.data })); }
  catch (error) { return response.status(503).json({ error: error instanceof Error ? error.message : "ค้นหา ticker ไม่สำเร็จ" }); }
});

app.get("/api/history/:symbol", async (request, response) => {
  const parsed = symbolSchema.safeParse(request.params.symbol);
  if (!parsed.success) return response.status(400).json({ error: "Ticker ไม่ถูกต้อง" });
  const range = z.enum(["1d", "5d", "1mo", "3mo", "6mo", "1y"]).safeParse(request.query.range ?? "1mo");
  if (!range.success) return response.status(400).json({ error: "ช่วงเวลาที่เลือกไม่ถูกต้อง" });
  try { return response.json(await callStockTool("get_history", { symbol: parsed.data, range: range.data, interval: "1d" })); }
  catch (error) { return response.status(503).json({ error: error instanceof Error ? error.message : "ดึงกราฟไม่สำเร็จ" }); }
});

app.get("/api/news/:symbol", async (request, response) => {
  const parsed = symbolSchema.safeParse(request.params.symbol);
  if (!parsed.success) return response.status(400).json({ error: "Ticker ไม่ถูกต้อง" });
  try { return response.json(await callStockTool("get_news", { symbol: parsed.data, limit: 6 })); }
  catch (error) { return response.status(503).json({ error: error instanceof Error ? error.message : "ดึงข่าวไม่สำเร็จ" }); }
});

app.post("/api/chat", async (request, response) => {
  const parsed = chatSchema.safeParse(request.body);
  if (!parsed.success) return response.status(400).json({ error: "กรุณาพิมพ์ข้อความไม่เกิน 4,000 ตัวอักษร และตรวจสอบ ticker" });

  response.status(200).set({
    "Content-Type": "text/event-stream; charset=utf-8",
    "Cache-Control": "no-cache, no-transform",
    Connection: "keep-alive",
    "X-Accel-Buffering": "no"
  });
  response.flushHeaders();
  const controller = new AbortController();
  response.on("close", () => controller.abort());

  try {
    await runAgent(parsed.data.message.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, ""), parsed.data.symbol, registry, (event) => sendEvent(response, event), controller.signal);
    if (!controller.signal.aborted) sendEvent(response, { type: "done" });
  } catch (error) {
    if (!controller.signal.aborted) sendEvent(response, { type: "error", message: error instanceof Error ? error.message : "Agent ทำงานไม่สำเร็จ" });
  } finally {
    if (!response.writableEnded) response.end();
  }
});

function subscribe(socket: WebSocket, symbols: string[]) {
  const parsed = z.array(symbolSchema).min(1).max(12).safeParse(symbols);
  if (!parsed.success) {
    socket.send(JSON.stringify({ type: "error", message: "รายการ ticker ไม่ถูกต้อง" }));
    return;
  }
  subscriptions.set(socket, parsed.data);
  socket.send(JSON.stringify({ type: "subscribed", symbols: parsed.data }));
}

const subscriptions = new Map<WebSocket, string[]>();
sockets.on("connection", (socket) => {
  subscribe(socket, defaultWatchlist);
  socket.on("message", (payload) => {
    try {
      const request = JSON.parse(payload.toString()) as { type?: string; symbols?: string[] };
      if (request.type === "subscribe" && Array.isArray(request.symbols)) subscribe(socket, request.symbols);
    } catch { socket.send(JSON.stringify({ type: "error", message: "ข้อความ subscribe ไม่ถูกต้อง" })); }
  });
  socket.on("close", () => subscriptions.delete(socket));
});

const priceTimer = setInterval(async () => {
  if (![...sockets.clients].some((socket) => socket.readyState === WebSocket.OPEN)) return;
  const symbols = [...new Set([...subscriptions.values()].flat())];
  const quotes = await Promise.all(symbols.map(async (symbol) => {
    try { return await callStockTool("get_quote", { symbol }); } catch { return null; }
  }));
  const quoteBySymbol = new Map((quotes.filter(Boolean) as Array<{ symbol: string }>).map((quote) => [quote.symbol, quote]));
  for (const socket of sockets.clients) {
    if (socket.readyState !== WebSocket.OPEN) continue;
    const subscribed = subscriptions.get(socket) ?? defaultWatchlist;
    const clientQuotes = subscribed.map((symbol) => quoteBySymbol.get(symbol)).filter(Boolean);
    socket.send(JSON.stringify({ type: "prices", quotes: clientQuotes, updatedAt: new Date().toISOString() }));
  }
}, 5000);

const port = Number(process.env.PORT || 3001);
await registry.connectAll();
httpServer.listen(port, () => console.info(`Stock Agent API listening on http://localhost:${port}`));

async function shutdown() {
  clearInterval(priceTimer);
  sockets.close();
  await registry.close();
  httpServer.close();
}

process.on("SIGINT", () => void shutdown());
process.on("SIGTERM", () => void shutdown());