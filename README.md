# Tape Market Desk

A small, original stock dashboard and research chat focused on US equities. The MVP contains a watchlist, simulated quote/history/news feeds, a chart, and an Agent that calls stock-data tools over MCP.

## Important data and cost notes

- The stock-data server currently runs in **mock mode only**. All displayed quotes, candles, fundamentals, market status, and headlines are synthetic examples; they are not current market data or real news. The UI labels these values as simulated.
- No market-data provider, paid account, or live market feed has been added. Do not use the mock values for investment decisions.
- The Agent runs locally with a deterministic mock response unless `ANTHROPIC_API_KEY` is set. Adding your own key enables Anthropic API calls and may incur charges on your account. No key is required for local development; never put one in chat or commit it to source control.
- This MVP has no authentication and is intended for local development only. Do not expose it to the public internet or use it for sensitive data.
- This release includes only the read-only stock-data MCP server. Analysis, portfolio, alerts, and paper trading are later scope; no real-order tool exists.

## Requirements

- Node.js 20 or newer
- npm 10 or newer

## Install and run

```sh
npm install
cp .env.example .env
npm run dev
```

The dashboard is at <http://localhost:5173> and the API is at <http://localhost:3001>. `mcp.config.json` starts the stock-data server as a child process. The default development path does not need an Anthropic key or a market-data key.

If the backend is unavailable, the UI shows an error state. It does not silently substitute fake client-side market values. When the backend is running, its mock feed is explicitly labeled as simulated.

## Checks

```sh
npm test
npm run typecheck
npm run build
```

The stock-data tests cover quote, history, fundamentals, news, symbol search, market status, and invalid symbols. The API test covers the mock Agent loop, tool timeline events, and response grounding in tool results.

## Test stock-data with MCP Inspector

List available tools over stdio:

```sh
npx --yes @modelcontextprotocol/inspector --cli node --import tsx mcp-servers/stock-data/src/index.ts --method tools/list
```

Call a mock tool:

```sh
npx --yes @modelcontextprotocol/inspector --cli node --import tsx mcp-servers/stock-data/src/index.ts --method tools/call --tool-name get_quote --tool-arg symbol=NVDA
```

The server has these read-only tools: `get_quote`, `get_history`, `get_fundamentals`, `get_news`, `search_symbol`, and `get_market_status`. It also exposes `watchlist://current`.

## MCP configuration

Edit `mcp.config.json` to add or disable servers. Tool names are prefixed with the server name to avoid collisions.

stdio example:

```json
{
  "enabled": true,
  "transport": "stdio",
  "command": "node",
  "args": ["server.js"],
  "cwd": "."
}
```

Streamable HTTP example:

```json
{
  "enabled": true,
  "transport": "http",
  "url": "http://localhost:8080/mcp",
  "headers": { "Authorization": "Bearer ${EXTERNAL_MCP_TOKEN}" }
}
```

Put any referenced environment variable in the local `.env` file. Do not commit credentials. MCP servers are external code: only configure servers you trust.

## API routes

- `GET /api/health`, `GET /api/status`
- `GET /api/watchlist?symbols=NVDA,AAPL`, `GET /api/quote/:symbol`
- `GET /api/history/:symbol?range=3mo`, `GET /api/news/:symbol`, `GET /api/search?q=NVDA`
- `POST /api/chat` streams `text_delta`, `tool_call_start`, `tool_call_result`, `tool_error`, and `done` events as SSE
- `ws://localhost:3001/ws/prices` sends subscribed quote updates; the browser reconnects and falls back to polling

The local API is rate-limited but has no user authentication. The watchlist is stored in browser local storage and chat history is kept only in the current page session.