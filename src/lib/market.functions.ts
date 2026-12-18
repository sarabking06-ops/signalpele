import { createServerFn } from "@tanstack/react-start";

import { parseKlines, type Candle } from "@/lib/strategy";

export type Ticker = {
  symbol: string;
  base: string;
  price: number;
  changePercent: number;
  quoteVolume: number;
};

export type BatchRow = {
  symbol: string;
  h4: Candle[];
  h1: Candle[];
  error: string | null;
};

const DATA = "https://data-api.binance.vision";
const SYMBOL = /^[A-Z0-9]{5,20}$/;
const STABLES = new Set([
  "USDC",
  "BUSD",
  "TUSD",
  "FDUSD",
  "DAI",
  "USDP",
  "EUR",
  "AEUR",
  "USD1",
  "USDE",
  "BFUSD",
  "XUSD",
  "USDS",
  "UST",
  "USTC",
  "SUSD",
  "GUSD",
  "USDD",
  "PYUSD",
  "RLUSD",
  "USDY",
  "USD0",
  "USDG",
]);

type CacheEntry<T> = { at: number; value: T };
const klineCache = new Map<string, CacheEntry<Candle[]>>();
let universeCache: CacheEntry<Ticker[]> | null = null;

export const fetchUniverse = createServerFn({ method: "GET" }).handler(async (): Promise<Ticker[]> => {
  if (universeCache && Date.now() - universeCache.at < 60_000) return universeCache.value;
  const raw = (await getJson(`${DATA}/api/v3/ticker/24hr`)) as Array<{
    symbol?: string;
    lastPrice?: string;
    priceChangePercent?: string;
    quoteVolume?: string;
  }>;
  if (!Array.isArray(raw)) throw new Error("فهرست بازار دریافت نشد");
  const rows: Ticker[] = [];
  for (const row of raw) {
    const symbol = row.symbol ?? "";
    if (!symbol.endsWith("USDT") || !SYMBOL.test(symbol)) continue;
    const base = symbol.slice(0, -4);
    if (STABLES.has(base) || base === "U" || isLeveraged(base)) continue;
    const price = Number(row.lastPrice);
    const quoteVolume = Number(row.quoteVolume);
    const changePercent = Number(row.priceChangePercent);
    if (!(price > 0) || !(quoteVolume > 0) || !Number.isFinite(changePercent)) continue;
    if (price > 0.97 && price < 1.03 && Math.abs(changePercent) < 1.5) continue;
    rows.push({ symbol, base, price, changePercent, quoteVolume });
  }
  rows.sort((a, b) => b.quoteVolume - a.quoteVolume);
  const top = rows.slice(0, 100);
  if (top.length < 20) throw new Error("بازار ارزهای معتبر را برنگرداند");
  universeCache = { at: Date.now(), value: top };
  return top;
});

export const loadBatch = createServerFn({ method: "POST" })
  .validator((input: unknown) => {
    const symbols = (input as { symbols?: unknown } | null)?.symbols;
    if (!Array.isArray(symbols) || symbols.length === 0 || symbols.length > 6) {
      throw new Error("درخواست نامعتبر است");
    }
    const clean: string[] = [];
    for (const symbol of symbols) {
      if (typeof symbol !== "string" || !SYMBOL.test(symbol) || !symbol.endsWith("USDT")) {
        throw new Error("نماد نامعتبر است");
      }
      clean.push(symbol);
    }
    return { symbols: clean };
  })
  .handler(async ({ data }): Promise<BatchRow[]> => {
    return Promise.all(
      data.symbols.map(async (symbol) => {
        try {
          const [h4, h1] = await Promise.all([
            loadKlines(symbol, "4h", 320),
            loadKlines(symbol, "1h", 180),
          ]);
          return { symbol, h4, h1, error: null };
        } catch (error) {
          return {
            symbol,
            h4: [],
            h1: [],
            error: error instanceof Error ? error.message : "دریافت کندل ناموفق بود",
          };
        }
      }),
    );
  });

async function loadKlines(symbol: string, interval: "4h" | "1h", limit: number): Promise<Candle[]> {
  const key = `${symbol}:${interval}`;
  const cached = klineCache.get(key);
  if (cached && Date.now() - cached.at < 120_000) return cached.value;
  const url = `${DATA}/api/v3/klines?symbol=${symbol}&interval=${interval}&limit=${limit}`;
  const raw = await getJson(url);
  const candles = parseKlines(raw);
  if (candles.length < 40) throw new Error("کندل کافی نیست");
  klineCache.set(key, { at: Date.now(), value: candles });
  return candles;
}

async function getJson(url: string): Promise<unknown> {
  let last = "بازار پاسخ نداد";
  for (let attempt = 0; attempt < 3; attempt++) {
    const response = await fetch(url, {
      headers: { accept: "application/json" },
      signal: AbortSignal.timeout(12_000),
    });
    if (response.status === 429 || response.status === 418) {
      last = "محدودیت درخواست بازار";
      await delay(350 * (attempt + 1));
      continue;
    }
    if (!response.ok) {
      last = `بازار پاسخ نداد (${response.status})`;
      if (response.status >= 500) {
        await delay(250 * (attempt + 1));
        continue;
      }
      throw new Error(last);
    }
    return response.json() as Promise<unknown>;
  }
  throw new Error(last);
}

function isLeveraged(base: string): boolean {
  if (/(BULL|BEAR)$/.test(base) && base.length >= 6) return true;
  return /^[A-Z0-9]{3,}(UP|DOWN)$/.test(base);
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}
