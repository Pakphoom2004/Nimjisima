import { z } from "zod";

export const supportedSymbolSchema = z.string().trim().min(1).max(16).regex(/^[A-Za-z0-9.^=-]+$/);

const stocks: Record<string, { name: string; price: number; currency: string; sector: string }> = {
  NVDA: { name: "NVIDIA Corporation", price: 142.87, currency: "USD", sector: "Semiconductors" },
  AMD: { name: "Advanced Micro Devices", price: 178.42, currency: "USD", sector: "Semiconductors" },
  AAPL: { name: "Apple Inc.", price: 232.15, currency: "USD", sector: "Technology" },
  MSFT: { name: "Microsoft Corporation", price: 415.32, currency: "USD", sector: "Technology" },
  TSLA: { name: "Tesla, Inc.", price: 338.23, currency: "USD", sector: "Automotive" },
  GOOGL: { name: "Alphabet Inc.", price: 172.64, currency: "USD", sector: "Technology" },
  AMZN: { name: "Amazon.com, Inc.", price: 198.12, currency: "USD", sector: "Consumer" }
};

export const defaultWatchlist = ["NVDA", "AAPL", "MSFT", "AMD", "TSLA"];

export function getQuote(symbol: string) {
  const ticker = symbol.toUpperCase();
  const stock = stocks[ticker];
  if (!stock) throw new Error(`ไม่พบ ${ticker} ในชุดข้อมูลตัวอย่าง ลอง NVDA, AAPL, MSFT, AMD, TSLA, GOOGL หรือ AMZN`);

  const wave = Math.sin(Date.now() / 120_000 + ticker.length) * 0.008;
  const price = Number((stock.price * (1 + wave)).toFixed(2));
  const change = Number((price * Math.cos(Date.now() / 600_000 + ticker.length) * 0.012).toFixed(2));
  return {
    symbol: ticker,
    name: stock.name,
    price,
    change,
    changePercent: Number((change / (price - change) * 100).toFixed(2)),
    volume: Math.round(18_000_000 + Math.abs(Math.sin(Date.now() / 900_000)) * 30_000_000),
    high: Number((price * 1.018).toFixed(2)),
    low: Number((price * 0.982).toFixed(2)),
    high52w: Number((price * 1.34).toFixed(2)),
    low52w: Number((price * 0.63).toFixed(2)),
    currency: stock.currency,
    updatedAt: new Date().toISOString(),
    source: "mock" as const
  };
}

export function getHistory(symbol: string, range = "1mo", interval = "1d") {
  getQuote(symbol);
  const count = range === "1d" ? 78 : range === "5d" ? 40 : 90;
  const base = stocks[symbol.toUpperCase()]!.price;
  const now = Math.floor(Date.now() / 1000);
  const candles = Array.from({ length: count }, (_, index) => {
    const trend = 0.94 + (index / count) * 0.06;
    const wave = Math.sin(index / 6) * 0.025 + Math.cos(index / 11) * 0.016;
    const close = Number((base * (trend + wave)).toFixed(2));
    const open = Number((close * (1 + Math.sin(index * 2.4) * 0.006)).toFixed(2));
    const spread = close * (0.004 + Math.abs(Math.cos(index)) * 0.009);
    return {
      time: now - (count - index) * (interval === "1d" ? 86400 : 3600),
      open,
      high: Number((Math.max(open, close) + spread).toFixed(2)),
      low: Number((Math.min(open, close) - spread).toFixed(2)),
      close,
      volume: Math.round(9_000_000 + Math.abs(Math.sin(index * 1.7)) * 26_000_000)
    };
  });
  return { symbol: symbol.toUpperCase(), range, interval, candles, source: "mock" as const };
}

export function getNews(symbol: string, limit = 5) {
  getQuote(symbol);
  const headlines = [
    `${symbol.toUpperCase()} shares draw renewed investor attention`,
    `Analysts review outlook for ${symbol.toUpperCase()} amid sector moves`,
    `${symbol.toUpperCase()} prepares for upcoming market session`,
    `Investors watch latest developments around ${symbol.toUpperCase()}`
  ];
  return {
    symbol: symbol.toUpperCase(),
    source: "mock" as const,
    articles: headlines.slice(0, Math.min(limit, headlines.length)).map((title, index) => ({
      title,
      sourceName: ["Market Brief", "Equity Wire", "Investor Journal", "Closing Bell"][index]!,
      publishedAt: new Date(Date.now() - index * 75 * 60_000).toISOString(),
      summary: "ตัวอย่างข่าวใน mock mode เท่านั้น ไม่มีการดึงข่าวจริง",
      untrusted: true as const
    }))
  };
}

export function searchSymbol(query: string) {
  const normalized = query.toLowerCase();
  return Object.entries(stocks)
    .filter(([symbol, stock]) => `${symbol} ${stock.name} ${stock.sector}`.toLowerCase().includes(normalized))
    .map(([symbol, stock]) => ({ symbol, ...stock }));
}

export function getFundamentals(symbol: string) {
  const quote = getQuote(symbol);
  const isNvidia = quote.symbol === "NVDA";
  return {
    symbol: quote.symbol,
    pe: isNvidia ? 52.3 : 31.7,
    eps: isNvidia ? 2.74 : 6.18,
    marketCap: isNvidia ? 3_480_000_000_000 : 1_250_000_000_000,
    dividendYield: isNvidia ? 0.03 : 0.52,
    beta: isNvidia ? 1.72 : 1.18,
    source: "mock" as const
  };
}

export function getMarketStatus(market: "US" | "NYSE" | "NASDAQ") {
  const now = new Date();
  const utcDay = now.getUTCDay();
  const minutesUtc = now.getUTCHours() * 60 + now.getUTCMinutes();
  const isWeekday = utcDay >= 1 && utcDay <= 5;
  const isRegularHours = minutesUtc >= 14 * 60 + 30 && minutesUtc < 21 * 60;
  const open = isWeekday && isRegularHours;
  return { market, open, status: open ? "open" : "closed", timezone: "America/New_York", source: "mock" as const };
}