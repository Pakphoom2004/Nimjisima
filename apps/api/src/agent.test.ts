import assert from "node:assert/strict";
import test from "node:test";
import type { McpRegistry } from "./mcp-registry.js";
import { runAgent, type AgentEvent } from "./agent.js";

test("mock agent emits tool timeline and grounds response in tool results", async () => {
  const previousKey = process.env.ANTHROPIC_API_KEY;
  delete process.env.ANTHROPIC_API_KEY;
  const calls: Array<{ name: string; input: unknown }> = [];
  const registry = {
    callTool: async (name: string, input: unknown) => {
      calls.push({ name, input });
      if (name.endsWith("get_quote")) return { symbol: "NVDA", price: 142.87, currency: "USD", changePercent: 1.25, source: "mock" };
      if (name.endsWith("get_news")) return { articles: [{ title: "Demo headline", sourceName: "Market Brief" }] };
      throw new Error(`Unexpected tool: ${name}`);
    }
  } as unknown as McpRegistry;
  const events: AgentEvent[] = [];

  try {
    await runAgent("Summarize NVDA", "NVDA", registry, (event) => events.push(event), new AbortController().signal);
  } finally {
    if (previousKey !== undefined) process.env.ANTHROPIC_API_KEY = previousKey;
  }

  assert.deepEqual(calls.map((call) => call.name).sort(), ["stock-data__get_news", "stock-data__get_quote"]);
  assert.equal(events.filter((event) => event.type === "tool_call_start").length, 2);
  assert.equal(events.filter((event) => event.type === "tool_call_result").length, 2);
  const response = events.filter((event) => event.type === "text_delta").map((event) => event.text).join("");
  assert.match(response, /142\.87/);
  assert.match(response, /Demo headline/);
  assert.match(response, /ข้อมูลจำลอง/);
});