import { useEffect, useMemo, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  Activity, ArrowDownRight, ArrowUpRight, BarChart3, Bot, Check, ChevronDown,
  ChevronRight, CircleAlert, Clock3, LoaderCircle, Menu, MessageSquareText,
  Newspaper, Plus, Search, Send, Sparkles, Square, X
} from "lucide-react";
import {
  Area, Bar, CartesianGrid, ComposedChart, ResponsiveContainer, Tooltip, XAxis, YAxis
} from "recharts";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3001";
const DEFAULT_WATCHLIST = ["NVDA", "AAPL", "MSFT", "AMD", "TSLA"];

type Quote = {
  symbol: string; name: string; price: number; change: number; changePercent: number;
  volume: number; high: number; low: number; high52w: number; low52w: number;
  currency: string; updatedAt: string; source: "mock" | "provider";
};
type Candle = { time: number; open: number; high: number; low: number; close: number; volume: number };
type Article = { title: string; sourceName: string; publishedAt: string; summary: string; untrusted: boolean };
type ToolCall = {
  id: string; name: string; input: unknown; state: "running" | "success" | "error";
  durationMs?: number; result?: unknown; error?: string;
};
type ChatMessage = { id: string; role: "user" | "assistant"; text: string; tools: ToolCall[]; streaming?: boolean };
type MobileTab = "market" | "news" | "agent";

async function getJson<T>(path: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, { signal });
  const body = await response.json() as T & { error?: string };
  if (!response.ok) throw new Error(body.error || `Request failed (${response.status})`);
  return body;
}

function readWatchlist() {
  try {
    const stored = localStorage.getItem("tape-watchlist");
    if (stored) {
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed) && parsed.every((item) => typeof item === "string")) return parsed as string[];
    }
  } catch { /* Use the default watchlist when local storage is unavailable. */ }
  return DEFAULT_WATCHLIST;
}

const money = (value: number, currency = "USD") => new Intl.NumberFormat("en-US", {
  style: "currency", currency, minimumFractionDigits: 2, maximumFractionDigits: 2
}).format(value);

const compact = (value: number) => new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(value);
const timeAgo = (value: string) => {
  const minutes = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 60_000));
  return minutes < 1 ? "Just now" : `${minutes}m ago`;
};
const dateLabel = (time: number) => new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(new Date(time * 1000));

function App() {
  const [watchlist, setWatchlist] = useState(readWatchlist);
  const [quotes, setQuotes] = useState<Record<string, Quote>>({});
  const [selectedSymbol, setSelectedSymbol] = useState("NVDA");
  const [chartRange, setChartRange] = useState("3mo");
  const [candles, setCandles] = useState<Candle[]>([]);
  const [news, setNews] = useState<Article[]>([]);
  const [loadingMarket, setLoadingMarket] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [marketError, setMarketError] = useState("");
  const [detailError, setDetailError] = useState("");
  const [serverMode, setServerMode] = useState("mock");
  const [connected, setConnected] = useState(false);
  const [search, setSearch] = useState("");
  const [newTicker, setNewTicker] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [addTickerError, setAddTickerError] = useState("");
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [mobileTab, setMobileTab] = useState<MobileTab>("market");
  const [isCompactLayout, setIsCompactLayout] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const activeRequest = useRef<AbortController | null>(null);
  const liveConnection = useRef(false);
  const symbolsKey = watchlist.join(",");

  const selectedQuote = quotes[selectedSymbol];
  const filteredWatchlist = useMemo(() => watchlist.filter((symbol) => {
    const quote = quotes[symbol];
    return `${symbol} ${quote?.name ?? ""}`.toLowerCase().includes(search.toLowerCase());
  }), [watchlist, quotes, search]);

  const refreshWatchlist = async (signal?: AbortSignal) => {
    const query = encodeURIComponent(watchlist.join(","));
    const result = await getJson<{ quotes: Quote[] }>(`/api/watchlist?symbols=${query}`, signal);
    setQuotes((current) => ({ ...current, ...Object.fromEntries(result.quotes.map((quote) => [quote.symbol, quote])) }));
  };

  useEffect(() => {
    const controller = new AbortController();
    setLoadingMarket(true);
    setMarketError("");
    Promise.all([
      refreshWatchlist(controller.signal),
      getJson<{ mode: string }>("/api/health", controller.signal).then((status) => setServerMode(status.mode))
    ]).catch((error: unknown) => {
      if (!controller.signal.aborted) setMarketError(error instanceof Error ? error.message : "Unable to load market data");
    }).finally(() => { if (!controller.signal.aborted) setLoadingMarket(false); });
    return () => controller.abort();
  }, [symbolsKey]);

  useEffect(() => {
    const controller = new AbortController();
    setLoadingDetail(true);
    setDetailError("");
    Promise.all([
      getJson<{ candles: Candle[] }>(`/api/history/${selectedSymbol}?range=${chartRange}`, controller.signal).then((data) => setCandles(data.candles)),
      getJson<{ articles: Article[] }>(`/api/news/${selectedSymbol}`, controller.signal).then((data) => setNews(data.articles))
    ]).catch((error: unknown) => {
      if (!controller.signal.aborted) setDetailError(error instanceof Error ? error.message : "Unable to load stock details");
    }).finally(() => { if (!controller.signal.aborted) setLoadingDetail(false); });
    return () => controller.abort();
  }, [selectedSymbol, chartRange]);

  useEffect(() => {
    let reconnectTimer: ReturnType<typeof setTimeout> | undefined;
    let socket: WebSocket | undefined;
    let stopped = false;
    let attempts = 0;
    const connect = () => {
      if (stopped) return;
      const url = import.meta.env.VITE_WS_URL || "ws://localhost:3001/ws/prices";
      socket = new WebSocket(url);
      socket.onopen = () => {
        attempts = 0;
        liveConnection.current = true;
        setConnected(true);
        socket?.send(JSON.stringify({ type: "subscribe", symbols: watchlist }));
      };
      socket.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data) as { type?: string; quotes?: Quote[] };
          if (payload.type === "prices" && payload.quotes) {
            setQuotes((current) => ({ ...current, ...Object.fromEntries(payload.quotes!.map((quote) => [quote.symbol, quote])) }));
          }
        } catch { /* Ignore malformed market frames and keep the socket available. */ }
      };
      socket.onclose = socket.onerror = () => {
        if (stopped || reconnectTimer) return;
        liveConnection.current = false;
        setConnected(false);
        attempts += 1;
        reconnectTimer = setTimeout(() => {
          reconnectTimer = undefined;
          connect();
        }, Math.min(1000 * 2 ** attempts, 15_000));
      };
    };
    const startupTimer = setTimeout(connect, 0);
    const fallback = setInterval(() => {
      if (!liveConnection.current) void refreshWatchlist().catch(() => undefined);
    }, 12_000);
    return () => {
      stopped = true;
      liveConnection.current = false;
      clearInterval(fallback);
      if (reconnectTimer) clearTimeout(reconnectTimer);
      clearTimeout(startupTimer);
      socket?.close();
    };
  }, [symbolsKey]);

  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  useEffect(() => {
    const breakpoint = window.matchMedia("(max-width: 1050px)");
    const updateLayout = () => setIsCompactLayout(breakpoint.matches);
    updateLayout();
    breakpoint.addEventListener("change", updateLayout);
    return () => breakpoint.removeEventListener("change", updateLayout);
  }, []);

  function updateWatchlist(next: string[]) {
    const unique = [...new Set(next.map((symbol) => symbol.toUpperCase()))];
    setWatchlist(unique);
    localStorage.setItem("tape-watchlist", JSON.stringify(unique));
    if (!unique.includes(selectedSymbol) && unique[0]) setSelectedSymbol(unique[0]);
  }

  async function addTicker(event: React.FormEvent) {
    event.preventDefault();
    const normalized = newTicker.trim().toUpperCase();
    if (!/^[A-Z]{1,5}$/.test(normalized)) {
      setAddTickerError("Enter a valid US ticker.");
      return;
    }
    setAddTickerError("");
    try {
      const matches = await getJson<Array<{ symbol: string }>>(`/api/search?q=${encodeURIComponent(normalized)}`);
      const match = matches.find((item) => item.symbol === normalized);
      if (!match) {
        setAddTickerError("Ticker is not in the demo universe.");
        return;
      }
    } catch (error) {
      setAddTickerError(error instanceof Error ? error.message : "Could not search tickers.");
      return;
    }
    updateWatchlist([...watchlist, normalized]);
    setSelectedSymbol(normalized);
    setNewTicker("");
    setShowAdd(false);
  }

  function removeTicker(symbol: string) {
    if (watchlist.length < 2) return;
    updateWatchlist(watchlist.filter((item) => item !== symbol));
  }

  async function sendMessage(text = chatInput) {
    const prompt = text.trim();
    if (!prompt || chatLoading) return;
    const userMessage: ChatMessage = { id: crypto.randomUUID(), role: "user", text: prompt, tools: [] };
    const assistantId = crypto.randomUUID();
    setMessages((current) => [...current, userMessage, { id: assistantId, role: "assistant", text: "", tools: [], streaming: true }]);
    setChatInput("");
    setChatLoading(true);
    setMobileTab("agent");
    const controller = new AbortController();
    activeRequest.current = controller;
    try {
      const response = await fetch(`${API_URL}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: prompt, symbol: selectedSymbol }),
        signal: controller.signal
      });
      if (!response.ok || !response.body) {
        const error = await response.json().catch(() => ({ error: "Agent request failed" })) as { error?: string };
        throw new Error(error.error || "Agent request failed");
      }
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let boundary = buffer.indexOf("\n\n");
        while (boundary >= 0) {
          const frame = buffer.slice(0, boundary);
          buffer = buffer.slice(boundary + 2);
          const dataLine = frame.split("\n").find((line) => line.startsWith("data: "));
          if (dataLine) handleAgentEvent(JSON.parse(dataLine.slice(6)) as Record<string, unknown>, assistantId);
          boundary = buffer.indexOf("\n\n");
        }
      }
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) {
        setMessages((current) => current.map((item) => item.id === assistantId
          ? { ...item, text: item.text || `Could not connect to the Agent. ${error instanceof Error ? error.message : "Try again."}`, streaming: false }
          : item));
      }
    } finally {
      activeRequest.current = null;
      setChatLoading(false);
      setMessages((current) => current.map((item) => item.id === assistantId ? { ...item, streaming: false } : item));
    }
  }

  function handleAgentEvent(event: Record<string, unknown>, assistantId: string) {
    setMessages((current) => current.map((message) => {
      if (message.id !== assistantId) return message;
      if (event.type === "text_delta") return { ...message, text: message.text + String(event.text ?? "") };
      if (event.type === "tool_call_start") return {
        ...message,
        tools: [...message.tools, { id: String(event.id), name: String(event.name), input: event.input, state: "running" }]
      };
      if (event.type === "tool_call_result") return {
        ...message,
        tools: message.tools.map((tool) => tool.id === event.id ? { ...tool, result: event.result, durationMs: Number(event.durationMs), state: "success" } : tool)
      };
      if (event.type === "tool_error") return {
        ...message,
        tools: message.tools.map((tool) => tool.id === event.id ? { ...tool, error: String(event.error), durationMs: Number(event.durationMs), state: "error" } : tool)
      };
      if (event.type === "error") return { ...message, text: message.text + `\n\n${String(event.message)}` };
      return message;
    }));
  }

  function stopAgent() { activeRequest.current?.abort(); }
  function clearChat() { stopAgent(); setMessages([]); }

  const chartData = candles.map((candle) => ({ ...candle, label: dateLabel(candle.time) }));
  const currentUpdated = selectedQuote?.updatedAt ? timeAgo(selectedQuote.updatedAt) : "Waiting for feed";

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand-lockup">
          <div className="brand-mark"><Activity size={18} strokeWidth={2.2} /></div>
          <div className="brand-name">TAPE<span> / MARKET DESK</span></div>
        </div>
        <div className="market-strip">
          <div><span className="market-label">MARKET DATA</span><strong>Demo feed</strong><span className="market-demo">Mock source</span></div>
          <div className="session-state"><span className="session-dot" /> US EQUITIES <span>·</span> SIMULATED</div>
        </div>
        <button className="icon-button top-menu" aria-label="Open menu"><Menu size={19} /></button>
      </header>

      <div className="disclaimer"><span className="disclaimer-tag">DEMO FEED</span> Data is simulated and may be delayed. Not investment advice.</div>

      <div className="workspace-grid">
        <aside className="watchlist-panel">
          <div className="panel-heading">
            <div><span className="eyebrow">YOUR UNIVERSE</span><h2>Watchlist <span className="count-badge">{watchlist.length}</span></h2></div>
            <button className="icon-button subtle-button" onClick={() => setShowAdd((value) => !value)} aria-label="Add ticker" title="Add ticker"><Plus size={17} /></button>
          </div>
          {showAdd && <form className="add-ticker-form" onSubmit={(event) => void addTicker(event)}><input value={newTicker} onChange={(event) => { setNewTicker(event.target.value); setAddTickerError(""); }} placeholder="Ticker (e.g. NVDA)" autoFocus /><button aria-label="Confirm add"><Check size={15} /></button>{addTickerError && <p className="add-ticker-error">{addTickerError}</p>}</form>}
          <label className="search-box"><Search size={15} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Filter symbols" /><kbd>/</kbd></label>
          <div className="watchlist-head"><span>ASSET</span><span>LAST</span></div>
          <div className="watchlist-items">
            {loadingMarket && !Object.keys(quotes).length ? <div className="inline-loading"><LoaderCircle className="spin" size={17} /> Loading watchlist</div> : null}
            {marketError && !Object.keys(quotes).length ? <div className="empty-message"><CircleAlert size={18} /><span>{marketError}<button onClick={() => void refreshWatchlist().catch(() => undefined)}>Retry connection</button></span></div> : null}
            {filteredWatchlist.map((symbol) => {
              const quote = quotes[symbol];
              const positive = (quote?.change ?? 0) >= 0;
              return <div key={symbol} className={`watch-row ${selectedSymbol === symbol ? "selected" : ""}`}>
                <button className="watch-row-main" onClick={() => setSelectedSymbol(symbol)}>
                  <span className="watch-symbol-icon">{symbol.slice(0, 1)}</span>
                  <span className="watch-identity"><strong>{symbol}</strong><small>{quote?.name || "US EQUITY"}</small></span>
                  <span className="watch-price"><strong>{quote ? money(quote.price) : "—"}</strong><small className={positive ? "positive-text" : "negative-text"}>{quote ? `${positive ? "+" : ""}${quote.changePercent.toFixed(2)}%` : "Waiting"}</small></span>
                </button>
                <button className="remove-ticker" onClick={() => removeTicker(symbol)} aria-label={`Remove ${symbol}`} title={`Remove ${symbol}`}><X size={13} /></button>
              </div>;
            })}
            {!filteredWatchlist.length && <div className="empty-message"><Search size={17} /> No symbols match that filter.</div>}
          </div>
          <div className="sidebar-bottom">
            <div className="feed-health"><span className={`health-dot ${connected ? "is-live" : "is-polling"}`} /><span>{connected ? "Socket connected" : "Polling fallback"}</span><span className="health-divider" />{serverMode === "mock" ? "Mock" : "Claude"}</div>
            <div className="sidebar-footnote">Prices shown here are synthetic demo data.</div>
          </div>
        </aside>

        <main className={`market-main ${mobileTab === "agent" ? "mobile-hidden" : ""} ${mobileTab === "news" ? "mobile-news-view" : ""}`}>
          <div className="mobile-watchlist-strip">{watchlist.map((symbol) => <button key={symbol} className={selectedSymbol === symbol ? "active" : ""} onClick={() => setSelectedSymbol(symbol)}>{symbol}</button>)}</div>
          <div className="ticker-overview">
            <div className="ticker-title-row">
              <div className="ticker-title"><span className="ticker-avatar">{selectedSymbol.slice(0, 1)}</span><div><div className="ticker-symbol-line"><h1>{selectedSymbol}</h1><span className="exchange-label">NASDAQ</span><button className="ticker-dropdown" aria-label="Select ticker"><ChevronDown size={15} /></button></div><p>{selectedQuote?.name || "US listed equity"}</p></div></div>
              <div className="quote-updated"><span className="mock-pill"><span /> SIMULATED</span><span>Updated {currentUpdated}</span></div>
            </div>
            <div className="price-line">
              <strong>{selectedQuote ? money(selectedQuote.price) : "—"}</strong>
              {selectedQuote && <span className={`change-pill ${selectedQuote.change >= 0 ? "gain" : "loss"}`}>{selectedQuote.change >= 0 ? <ArrowUpRight size={15} /> : <ArrowDownRight size={15} />}{money(Math.abs(selectedQuote.change))} ({selectedQuote.changePercent > 0 ? "+" : ""}{selectedQuote.changePercent.toFixed(2)}%)</span>}
            </div>
            <div className="quote-stats">
              <div><span>DAY HIGH</span><strong>{selectedQuote ? money(selectedQuote.high) : "—"}</strong></div>
              <div><span>DAY LOW</span><strong>{selectedQuote ? money(selectedQuote.low) : "—"}</strong></div>
              <div><span>VOLUME</span><strong>{selectedQuote ? compact(selectedQuote.volume) : "—"}</strong></div>
              <div><span>52W RANGE</span><strong>{selectedQuote ? `${money(selectedQuote.low52w)} – ${money(selectedQuote.high52w)}` : "—"}</strong></div>
            </div>
          </div>

          {(!isCompactLayout || mobileTab === "market") && <section className="chart-section">
            <div className="section-heading chart-heading">
              <div><span className="eyebrow">PRICE ACTION</span><h2>Market chart</h2></div>
              <div className="chart-tools"><div className="chart-legend"><span className="legend-line" /> Price <span className="legend-volume" /> Volume</div><div className="range-switch">{[["1d", "1D"], ["5d", "1W"], ["1mo", "1M"], ["3mo", "3M"], ["1y", "1Y"]].map(([value, label]) => <button key={value} className={chartRange === value ? "active" : ""} onClick={() => setChartRange(value!)}>{label}</button>)}</div></div>
            </div>
            <div className="chart-canvas">
              {loadingDetail && !candles.length ? <div className="chart-empty"><LoaderCircle className="spin" size={20} /> Loading chart data</div> : null}
              {!loadingDetail && detailError && !candles.length ? <div className="chart-empty"><CircleAlert size={20} /><span>{detailError}</span><button onClick={() => window.location.reload()}>Retry</button></div> : null}
              {!loadingDetail && !detailError && candles.length > 0 ? <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={chartData} margin={{ top: 14, right: 2, left: 0, bottom: 0 }}>
                  <defs><linearGradient id="priceFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#2c8268" stopOpacity={0.19} /><stop offset="100%" stopColor="#2c8268" stopOpacity={0.005} /></linearGradient></defs>
                  <CartesianGrid vertical={false} stroke="#e9edeb" strokeDasharray="3 5" />
                  <XAxis dataKey="time" type="number" domain={["dataMin", "dataMax"]} tickFormatter={(value) => dateLabel(value)} tick={{ fill: "#87928e", fontSize: 10 }} axisLine={false} tickLine={false} minTickGap={45} />
                  <YAxis yAxisId="price" orientation="right" domain={["auto", "auto"]} tickFormatter={(value) => `$${Number(value).toFixed(0)}`} tick={{ fill: "#87928e", fontSize: 10 }} axisLine={false} tickLine={false} width={49} />
                  <YAxis yAxisId="volume" hide domain={[0, "dataMax * 5"]} />
                  <Tooltip content={<ChartTooltip />} />
                  <Bar yAxisId="volume" dataKey="volume" barSize={5} fill="#9fbab0" radius={[2, 2, 0, 0]} opacity={0.5} />
                  <Area yAxisId="price" type="monotone" dataKey="close" stroke="#26795f" strokeWidth={2} fill="url(#priceFill)" activeDot={{ r: 4, strokeWidth: 0, fill: "#26795f" }} />
                </ComposedChart>
              </ResponsiveContainer> : null}
            </div>
            <div className="chart-caption"><span><span className="caption-dot" /> DEMO OHLCV</span><span>Illustrative data only · Not exchange-sourced</span></div>
          </section>}

          <section className={`news-section ${mobileTab === "news" ? "mobile-news-focus" : ""}`}>
            <div className="section-heading news-heading">
              <div><span className="eyebrow">THE LATEST</span><h2><Newspaper size={18} /> News &amp; signals</h2></div>
              <button className="text-button" onClick={() => setMobileTab("news")}>View feed <ChevronRight size={15} /></button>
            </div>
            {loadingDetail && !news.length ? <div className="news-state"><LoaderCircle className="spin" size={17} /> Loading headlines</div> : null}
            {!loadingDetail && detailError && !news.length ? <div className="news-state error-state"><CircleAlert size={17} /> {detailError}</div> : null}
            {!loadingDetail && !detailError && news.length === 0 ? <div className="news-state">No headlines yet. Check back when the feed is available.</div> : null}
            <div className="news-list">{news.slice(0, 4).map((article, index) => <article key={`${article.title}-${index}`} className="news-item">
              <div className="news-marker">{String(index + 1).padStart(2, "0")}</div>
              <div className="news-copy"><div className="news-meta"><span>{article.sourceName}</span><span className="meta-dot">·</span><time>{timeAgo(article.publishedAt)}</time><span className="demo-chip">DEMO</span></div><h3>{article.title}</h3><p>{article.summary}</p></div>
              <ChevronRight className="news-arrow" size={16} />
            </article>)}</div>
            <div className="news-source-note">Headlines are synthetic examples for UI testing, not current news.</div>
          </section>
        </main>

        <aside className={`agent-panel ${mobileTab === "agent" ? "mobile-agent-focus" : ""}`}>
          <div className="agent-heading">
            <div className="agent-title-block"><div className="agent-icon"><Bot size={17} /></div><div><h2>Research agent</h2><span><span className="agent-status-dot" /> {serverMode === "mock" ? "Local demo mode" : "Claude connected"}</span></div></div>
            <button className="icon-button subtle-button" onClick={clearChat} aria-label="Clear chat" title="Clear chat"><X size={16} /></button>
          </div>
          <div className="agent-context"><span>CONTEXT</span><strong>{selectedSymbol}</strong><span className="context-divider" /><span>US EQUITY</span></div>

          <div className="chat-scroll">
            {!messages.length && <div className="agent-welcome">
              <div className="welcome-mark"><Sparkles size={18} /></div><span className="eyebrow">RESEARCH, NOT RECOMMENDATIONS</span>
              <h3>What would you like to know about <em>{selectedSymbol}</em>?</h3>
              <p>I can pull quotes and headlines from the connected stock-data tools. Demo feed values are synthetic.</p>
              <div className="quick-prompts"><button onClick={() => void sendMessage(`Summarize ${selectedSymbol} using the latest available quote and headlines`)}><BarChart3 size={14} /> Snapshot this stock</button><button onClick={() => void sendMessage(`Compare ${selectedSymbol} with AMD`)}><Activity size={14} /> Compare with AMD</button><button onClick={() => void sendMessage(`What are the latest headlines for ${selectedSymbol}?`)}><Newspaper size={14} /> Find recent headlines</button></div>
            </div>}
            <div className="chat-messages">{messages.map((message) => <div key={message.id} className={`message message-${message.role}`}>
              {message.role === "user" ? <div className="user-bubble">{message.text}</div> : <div className="assistant-message">
                {!!message.tools.length && <div className="tool-timeline"><div className="timeline-heading"><span className="timeline-rule" /> TOOL ACTIVITY <span className="timeline-rule" /></div>{message.tools.map((tool) => <details key={tool.id} className={`tool-card tool-${tool.state}`} open={tool.state === "running"}>
                  <summary><span className="tool-status">{tool.state === "running" ? <LoaderCircle className="spin" size={14} /> : tool.state === "success" ? <Check size={14} /> : <CircleAlert size={14} />}</span><span className="tool-name">{tool.name.replace("stock-data__", "")}</span><span className="tool-duration">{tool.durationMs === undefined ? "Running" : `${tool.durationMs} ms`}</span><ChevronDown size={13} /></summary>
                  <div className="tool-detail"><span>INPUT</span><pre>{JSON.stringify(tool.input, null, 2)}</pre>{tool.error ? <><span>ERROR</span><p className="tool-error-text">{tool.error}</p></> : tool.result !== undefined ? <><span>RESULT</span><pre>{JSON.stringify(tool.result, null, 2).slice(0, 720)}</pre></> : null}</div>
                </details>)}</div>}
                {message.text ? <div className="markdown-body"><ReactMarkdown remarkPlugins={[remarkGfm]}>{message.text}</ReactMarkdown></div> : message.streaming ? <span className="thinking-state"><span /><span /><span /> Checking tools</span> : null}
                {message.streaming && message.text ? <span className="stream-caret" /> : null}
              </div>}
            </div>)}</div>
            {chatLoading && <div className="chat-working"><LoaderCircle className="spin" size={13} /> Agent is working</div>}
            <div ref={chatEndRef} />
          </div>

          <div className="composer-wrap">
            <div className="composer"><textarea value={chatInput} onChange={(event) => setChatInput(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); void sendMessage(); } }} placeholder={`Ask about ${selectedSymbol}...`} rows={2} disabled={chatLoading} /><div className="composer-actions"><span>↵ to send · Shift + ↵ for new line</span>{chatLoading ? <button className="stop-button" onClick={stopAgent} aria-label="Stop agent"><Square size={13} fill="currentColor" /> Stop</button> : <button className="send-button" onClick={() => void sendMessage()} disabled={!chatInput.trim()} aria-label="Send message"><Send size={15} /></button>}</div></div>
            <p className="agent-disclaimer">AI can be wrong. This is not investment advice.</p>
          </div>
        </aside>
      </div>

      <nav className="mobile-tabs" aria-label="Main navigation"><button className={mobileTab === "market" ? "active" : ""} onClick={() => setMobileTab("market")}><BarChart3 size={17} />Market</button><button className={mobileTab === "news" ? "active" : ""} onClick={() => setMobileTab("news")}><Newspaper size={17} />News</button><button className={mobileTab === "agent" ? "active" : ""} onClick={() => setMobileTab("agent")}><MessageSquareText size={17} />Agent</button></nav>
      <footer className="status-footer"><span><span className={`health-dot ${connected ? "is-live" : "is-polling"}`} /> {connected ? "Live socket" : "Polling fallback"}</span><span><Clock3 size={12} /> {selectedQuote?.updatedAt ? `Updated ${currentUpdated}` : "Awaiting market feed"}</span><span className="footer-disclaimer">Data is simulated and may be delayed. Not investment advice.</span></footer>
    </div>
  );
}

function ChartTooltip({ active, payload }: { active?: boolean; payload?: Array<{ payload: Candle }> }) {
  if (!active || !payload?.length) return null;
  const point = payload[0]!.payload;
  return <div className="chart-tooltip"><span>{dateLabel(point.time)}</span><strong>{money(point.close)}</strong><small>Vol {compact(point.volume)}</small></div>;
}

export default App;