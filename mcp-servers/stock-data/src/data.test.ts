import assert from "node:assert/strict";
import test from "node:test";
import { getFundamentals, getHistory, getMarketStatus, getNews, getQuote, searchSymbol, supportedSymbolSchema } from "./data.js";

test("quote returns clearly labeled mock market data", () => {
  const quote = getQuote("nvda");
  assert.equal(quote.symbol, "NVDA");
  assert.equal(quote.currency, "USD");
  assert.equal(quote.source, "mock");
  assert.ok(Number.isFinite(quote.price));
});

test("unsupported symbols fail with a readable message", () => {
  assert.throws(() => getQuote("NOPE"), /ไม่พบ NOPE/);
});

test("history returns ordered OHLCV candles", () => {
  const candles = getHistory("AAPL", "1mo", "1d").candles;
  assert.equal(candles.length, 90);
  assert.ok(candles.every((candle) => candle.high >= candle.low && candle.volume > 0));
  assert.ok(candles[0]!.time < candles.at(-1)!.time);
});

test("news is marked as mock and untrusted", () => {
  const news = getNews("MSFT", 2);
  assert.equal(news.source, "mock");
  assert.equal(news.articles.length, 2);
  assert.ok(news.articles.every((article) => article.untrusted));
});

test("symbol search matches tickers and company names", () => {
  assert.equal(searchSymbol("nvidia")[0]?.symbol, "NVDA");
  assert.ok(searchSymbol("AAPL").some((stock) => stock.name === "Apple Inc."));
});

test("fundamentals and market status are explicitly mock-sourced", () => {
  assert.equal(getFundamentals("NVDA").source, "mock");
  assert.equal(getMarketStatus("NASDAQ").source, "mock");
});

test("ticker input schema rejects malformed symbols", () => {
  assert.equal(supportedSymbolSchema.safeParse("NVDA").success, true);
  assert.equal(supportedSymbolSchema.safeParse("NVDA<script>").success, false);
});