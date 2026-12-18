import { n as TSS_SERVER_FUNCTION, t as createServerFn } from "./ssr.mjs";
import { n as parseKlines } from "./strategy-xdXvpZQU.mjs";
// node_modules/.nitro/vite/services/ssr/assets/market.functions-CGoLFjFF.js
var createServerRpc = (serverFnMeta, splitImportFn) => {
	const url = "/_serverFn/" + serverFnMeta.id;
	return Object.assign(splitImportFn, {
		url,
		serverFnMeta,
		[TSS_SERVER_FUNCTION]: true
	});
};
var DATA = "https://data-api.binance.vision";
var SYMBOL = /^[A-Z0-9]{5,20}$/;
var STABLES = /* @__PURE__ */ new Set([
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
	"USDG"
]);
var klineCache = /* @__PURE__ */ new Map();
var universeCache = null;
var fetchUniverse_createServerFn_handler = createServerRpc({
	id: "15891fbdf9919dfba88ffddd30091692986afccfd35e3fce811aaa4a6caa50af",
	name: "fetchUniverse",
	filename: "src/lib/market.functions.ts"
}, (opts) => fetchUniverse.__executeServer(opts));
var fetchUniverse = createServerFn({ method: "GET" }).handler(fetchUniverse_createServerFn_handler, async () => {
	if (universeCache && Date.now() - universeCache.at < 6e4) return universeCache.value;
	const raw = await getJson(`${DATA}/api/v3/ticker/24hr`);
	if (!Array.isArray(raw)) throw new Error("فهرست بازار دریافت نشد");
	const rows = [];
	for (const row of raw) {
		const symbol = row.symbol ?? "";
		if (!symbol.endsWith("USDT") || !SYMBOL.test(symbol)) continue;
		const base = symbol.slice(0, -4);
		if (STABLES.has(base) || base === "U" || isLeveraged(base)) continue;
		const price = Number(row.lastPrice);
		const quoteVolume = Number(row.quoteVolume);
		const changePercent = Number(row.priceChangePercent);
		if (!(price > 0) || !(quoteVolume > 0) || !Number.isFinite(changePercent)) continue;
		if (price > .97 && price < 1.03 && Math.abs(changePercent) < 1.5) continue;
		rows.push({
			symbol,
			base,
			price,
			changePercent,
			quoteVolume
		});
	}
	rows.sort((a, b) => b.quoteVolume - a.quoteVolume);
	const top = rows.slice(0, 100);
	if (top.length < 20) throw new Error("بازار ارزهای معتبر را برنگرداند");
	universeCache = {
		at: Date.now(),
		value: top
	};
	return top;
});
var loadBatch_createServerFn_handler = createServerRpc({
	id: "54ec7819b93379d108cb5ebb57350e7a5bc0fd7e64183bea20d047d2faddb364",
	name: "loadBatch",
	filename: "src/lib/market.functions.ts"
}, (opts) => loadBatch.__executeServer(opts));
var loadBatch = createServerFn({ method: "POST" }).validator((input) => {
	const symbols = input?.symbols;
	if (!Array.isArray(symbols) || symbols.length === 0 || symbols.length > 6) throw new Error("درخواست نامعتبر است");
	const clean = [];
	for (const symbol of symbols) {
		if (typeof symbol !== "string" || !SYMBOL.test(symbol) || !symbol.endsWith("USDT")) throw new Error("نماد نامعتبر است");
		clean.push(symbol);
	}
	return { symbols: clean };
}).handler(loadBatch_createServerFn_handler, async ({ data }) => {
	return Promise.all(data.symbols.map(async (symbol) => {
		try {
			const [h4, h1] = await Promise.all([loadKlines(symbol, "4h", 320), loadKlines(symbol, "1h", 180)]);
			return {
				symbol,
				h4,
				h1,
				error: null
			};
		} catch (error) {
			return {
				symbol,
				h4: [],
				h1: [],
				error: error instanceof Error ? error.message : "دریافت کندل ناموفق بود"
			};
		}
	}));
});
async function loadKlines(symbol, interval, limit) {
	const key = `${symbol}:${interval}`;
	const cached = klineCache.get(key);
	if (cached && Date.now() - cached.at < 12e4) return cached.value;
	const raw = await getJson(`${DATA}/api/v3/klines?symbol=${symbol}&interval=${interval}&limit=${limit}`);
	const candles = parseKlines(raw);
	if (candles.length < 40) throw new Error("کندل کافی نیست");
	klineCache.set(key, {
		at: Date.now(),
		value: candles
	});
	return candles;
}
async function getJson(url) {
	let last = "بازار پاسخ نداد";
	for (let attempt = 0; attempt < 3; attempt++) {
		const response = await fetch(url, {
			headers: { accept: "application/json" },
			signal: AbortSignal.timeout(12e3)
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
		return response.json();
	}
	throw new Error(last);
}
function isLeveraged(base) {
	if (/(BULL|BEAR)$/.test(base) && base.length >= 6) return true;
	return /^[A-Z0-9]{3,}(UP|DOWN)$/.test(base);
}
function delay(ms) {
	return new Promise((resolve) => {
		setTimeout(resolve, ms);
	});
}
export { fetchUniverse_createServerFn_handler, loadBatch_createServerFn_handler };
