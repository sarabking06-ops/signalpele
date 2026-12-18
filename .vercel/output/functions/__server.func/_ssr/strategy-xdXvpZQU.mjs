// node_modules/.nitro/vite/services/ssr/assets/strategy-xdXvpZQU.js
var WING = 3;
var MAX_RISK = 10;
function parseKlines(raw) {
	if (!Array.isArray(raw)) return [];
	const out = [];
	for (const row of raw) {
		if (!Array.isArray(row) || row.length < 7) continue;
		const candle = {
			time: Number(row[0]),
			open: Number(row[1]),
			high: Number(row[2]),
			low: Number(row[3]),
			close: Number(row[4]),
			volume: Number(row[5]),
			closeTime: Number(row[6])
		};
		if (Number.isFinite(candle.time) && Number.isFinite(candle.open) && Number.isFinite(candle.high) && Number.isFinite(candle.low) && Number.isFinite(candle.close) && candle.high >= candle.low) out.push(candle);
	}
	return out;
}
function dropForming(candles, now = Date.now()) {
	const closed = candles.filter((c) => c.closeTime <= now);
	return closed.length >= 40 ? closed : candles;
}
function analyzePair(ticker, h4raw, h1raw, error = null) {
	const h4 = dropForming(h4raw);
	const h1 = dropForming(h1raw);
	const baseResult = () => ({
		symbol: ticker.symbol,
		base: ticker.base,
		price: ticker.price,
		changePercent: ticker.changePercent,
		quoteVolume: ticker.quoteVolume,
		trend: "range",
		trendDetail: "",
		status: "none",
		statusLabel: "بدون ستاپ",
		side: null,
		zones: [],
		activeZone: null,
		trendline: null,
		entry: null,
		stop: null,
		takeProfit: null,
		riskReward: null,
		riskPercent: null,
		distancePercent: null,
		atZone: false,
		targetKind: null,
		confirmations: [],
		checks: [],
		notes: [],
		score: 0,
		h4,
		h1,
		error
	});
	if (error || h4.length < 70 || h1.length < 40 || !(ticker.price > 0)) {
		const empty = baseResult();
		empty.notes = [error ?? "داده چهارساعته یا یک‌ساعته برای این ارز کافی نیست"];
		empty.checks = failedChecks(empty.notes[0] ?? "");
		return empty;
	}
	const atr = averageTrueRange(h4, 14);
	const { highs, lows } = findPivots(h4, WING);
	const trendInfo = classifyTrend(h4, lows, highs);
	const demand = dedupeZones(demandZones(h4, lows, atr));
	const supply = dedupeZones(supplyZones(h4, highs, atr));
	const price = ticker.price;
	if (trendInfo.trend === "bullish") return finishLong(ticker, h4, h1, trendInfo, demand, lows, highs, atr, price);
	if (trendInfo.trend === "bearish") return finishShort(ticker, h4, h1, trendInfo, supply, lows, highs, atr, price);
	const empty = baseResult();
	empty.trend = "range";
	empty.trendDetail = trendInfo.detail;
	empty.zones = [...demand, ...supply].slice(-6);
	empty.notes = ["روند چهارساعته مشخص نیست؛ ورود در جهت روند انجام نمی‌شود"];
	empty.checks = [
		{
			id: "trend",
			label: "تعیین روند در چهارساعته",
			ok: false,
			detail: trendInfo.detail
		},
		{
			id: "pullback",
			label: "برگشت به ناحیه",
			ok: false,
			detail: "بدون روند، اصلاح قابل معامله تعریف نمی‌شود"
		},
		{
			id: "confirm",
			label: "تأیید در یک‌ساعته",
			ok: false,
			detail: "تا روند مشخص نشود تأیید ورود بررسی نمی‌شود"
		},
		{
			id: "risk",
			label: "حد ضرر و حد سود",
			ok: false,
			detail: "حدها فقط روی ستاپ هم‌جهت با روند گذاشته می‌شوند"
		}
	];
	empty.score = 4;
	empty.atZone = false;
	return empty;
}
function finishLong(ticker, h4, h1, trendInfo, zones, lows, highs, atr, price) {
	const zone = pickDemand(zones, price);
	const trendline = lineThrough(lows.slice(-4), "up");
	const side = "long";
	let inZone = false;
	let near = false;
	let distancePercent = null;
	let impulse = false;
	let pullback = 0;
	if (zone) {
		const trip = excursion(h4, zone, "up");
		impulse = trip.extreme >= zone.high + atr * .9;
		pullback = trip.span > 0 ? (trip.extreme - price) / trip.span : 0;
		const pad = atr * .15;
		const tagged = h1.slice(-8).some((c) => hitsZone(c, zone, pad));
		const inside = price >= zone.low && price <= zone.high;
		const above = price - zone.high;
		const bounced = tagged && above >= 0 && above <= atr * .3;
		inZone = impulse && (inside || bounced);
		const gap = above;
		near = impulse && !inZone && gap > 0 && gap <= Math.max(atr * 1.05, price * .012) && pullback >= .28;
		distancePercent = price <= zone.high ? 0 : gap / price * 100;
	}
	const confirm = reversal(h1, "long");
	const plan = zone && impulse ? longPlan(h4, zone, highs, price, atr) : null;
	const riskOk = !!plan && plan.riskPercent <= MAX_RISK && plan.riskPercent >= .5 && plan.riskReward >= 2;
	const ready = trendInfo.trend === "bullish" && inZone && confirm.ok && riskOk;
	let status = "trend";
	if (ready) status = "ready";
	else if (zone && impulse && (inZone || near)) status = "watch";
	else status = "trend";
	const notes = [];
	if (zone && !impulse) notes.push("ناحیه حمایت هنوز یک حرکت قدرتمند نداده است");
	if (inZone && !confirm.ok) notes.push("قیمت داخل حمایت است؛ منتظر نشانه خریدار در یک‌ساعته");
	if (confirm.ok && zone && !inZone) notes.push("نشانه یک‌ساعته هست، ولی قیمت هنوز به حمایت نرسیده");
	if (plan && plan.riskPercent > MAX_RISK) notes.push("فاصله تا کف معتبر بیشتر از ده درصد است و ستاپ آماده حساب نمی‌شود");
	if (plan && plan.riskPercent < .5) notes.push("حد ضرر از نویز قیمت کوچک‌تر است و ستاپ آماده حساب نمی‌شود");
	if (plan?.targetKind === "minimum" && inZone) notes.push("مقاومت بعدی نزدیک‌تر از دو برابر ریسک است؛ حد سود روی حداقل ۲R می‌ماند");
	const zoneText = zone ? `${fmt(zone.low)} تا ${fmt(zone.high)}` : "ناحیه حمایت معتبری پیدا نشد";
	const checks = [
		{
			id: "trend",
			label: "تعیین روند در چهارساعته",
			ok: true,
			detail: trendInfo.detail
		},
		{
			id: "pullback",
			label: "برگشت قیمت به حمایت",
			ok: inZone,
			detail: !zone ? "کف پله‌ایِ شکسته‌نشده برای حمایت پیدا نشد" : !impulse ? `ناحیه ${zoneText} هنوز مبدأ یک لگ صعودی نبوده` : inZone ? `قیمت به حمایت ${zoneText} برگشته` : near ? `اصلاح شروع شده و ${Math.abs(distancePercent ?? 0).toFixed(1)}٪ با سقف حمایت فاصله دارد` : `قیمت هنوز به حمایت ${zoneText} نرسیده`
		},
		{
			id: "confirm",
			label: "تأیید برگشت خریداران در یک‌ساعته",
			ok: confirm.ok && inZone,
			detail: confirm.ok && inZone ? confirm.reasons.join(" و ") : confirm.reasons.length > 0 ? `${confirm.reasons.join(" و ")} دیده شده، ولی هنوز معیار برگشت به ناحیه کامل نیست` : "پوشا، چکش، یا شکست کندل فروشنده هنوز دیده نشده"
		},
		{
			id: "risk",
			label: "حد ضرر زیر کف معتبر و سود حداقل دو برابر",
			ok: !!ready || !!plan && riskOk && inZone && confirm.ok,
			detail: plan ? `حد ضرر ${fmt(plan.stop)} زیر آخرین کف · ریسک ${plan.riskPercent.toFixed(1)}٪ · حد سود ${fmt(plan.takeProfit)} (${plan.riskReward.toFixed(1)}R)` : "بدون ناحیه معتبر، کف حد ضرر مشخص نیست"
		}
	];
	if (ready) checks[3].ok = true;
	const statusLabel = status === "ready" ? "آماده خرید" : status === "watch" ? "چشم‌انتظار تأیید" : "روند صعودی، دور از حمایت";
	const score = (status === "ready" ? 80 : status === "watch" ? 48 : 18) + (inZone ? 12 : near ? 6 : 0) + Math.min(8, ticker.quoteVolume > 0 ? Math.log10(ticker.quoteVolume) : 0);
	return {
		symbol: ticker.symbol,
		base: ticker.base,
		price,
		changePercent: ticker.changePercent,
		quoteVolume: ticker.quoteVolume,
		trend: "bullish",
		trendDetail: trendInfo.detail,
		status,
		statusLabel,
		side,
		zones: zones.slice(-5),
		activeZone: zone,
		trendline,
		entry: plan && (status === "ready" || status === "watch") ? price : null,
		stop: plan && (status === "ready" || status === "watch") ? plan.stop : null,
		takeProfit: plan && (status === "ready" || status === "watch") ? plan.takeProfit : null,
		riskReward: plan && (status === "ready" || status === "watch") ? plan.riskReward : null,
		riskPercent: plan && (status === "ready" || status === "watch") ? plan.riskPercent : null,
		distancePercent,
		atZone: inZone,
		targetKind: plan?.targetKind ?? null,
		confirmations: confirm.reasons,
		checks,
		notes,
		score,
		h4,
		h1,
		error: null
	};
}
function finishShort(ticker, h4, h1, trendInfo, zones, lows, highs, atr, price) {
	const zone = pickSupply(zones, price);
	const trendline = lineThrough(highs.slice(-4), "down");
	let inZone = false;
	let near = false;
	let distancePercent = null;
	let impulse = false;
	if (zone) {
		const trip = excursion(h4, zone, "down");
		impulse = trip.extreme <= zone.low - atr * .9;
		const pullback = trip.span > 0 ? (price - trip.extreme) / trip.span : 0;
		const pad = atr * .15;
		const tagged = h1.slice(-8).some((c) => hitsZone(c, zone, pad));
		const inside = price <= zone.high && price >= zone.low;
		const below = zone.low - price;
		const bounced = tagged && below >= 0 && below <= atr * .3;
		inZone = impulse && (inside || bounced);
		const gap = below;
		near = impulse && !inZone && gap > 0 && gap <= Math.max(atr * 1.05, price * .012) && pullback >= .28;
		distancePercent = price >= zone.low ? 0 : gap / price * 100;
	}
	const confirm = reversal(h1, "short");
	const plan = zone && impulse ? shortPlan(h4, zone, lows, price, atr) : null;
	const riskOk = !!plan && plan.riskPercent <= MAX_RISK && plan.riskPercent >= .5 && plan.riskReward >= 2;
	const ready = inZone && confirm.ok && riskOk;
	let status = "trend";
	if (ready) status = "ready";
	else if (zone && impulse && (inZone || near)) status = "watch";
	const notes = [];
	if (zone && !impulse) notes.push("ناحیه مقاومت هنوز یک افت قدرتمند نداده است");
	if (inZone && !confirm.ok) notes.push("قیمت داخل مقاومت است؛ منتظر نشانه فروشنده در یک‌ساعته");
	if (confirm.ok && zone && !inZone) notes.push("نشانه یک‌ساعته هست، ولی قیمت هنوز به مقاومت نرسیده");
	if (plan && plan.riskPercent > MAX_RISK) notes.push("فاصله تا سقف معتبر بیشتر از ده درصد است و ستاپ آماده حساب نمی‌شود");
	if (plan && plan.riskPercent < .5) notes.push("حد ضرر از نویز قیمت کوچک‌تر است و ستاپ آماده حساب نمی‌شود");
	const zoneText = zone ? `${fmt(zone.low)} تا ${fmt(zone.high)}` : "ناحیه مقاومت معتبری پیدا نشد";
	const checks = [
		{
			id: "trend",
			label: "تعیین روند در چهارساعته",
			ok: true,
			detail: trendInfo.detail
		},
		{
			id: "pullback",
			label: "برگشت قیمت به مقاومت",
			ok: inZone,
			detail: !zone ? "سقف پله‌ایِ شکسته‌نشده برای مقاومت پیدا نشد" : !impulse ? `ناحیه ${zoneText} هنوز مبدأ یک لگ نزولی نبوده` : inZone ? `قیمت به مقاومت ${zoneText} برگشته` : near ? `اصلاح شروع شده و ${Math.abs(distancePercent ?? 0).toFixed(1)}٪ با کف مقاومت فاصله دارد` : `قیمت هنوز به مقاومت ${zoneText} نرسیده`
		},
		{
			id: "confirm",
			label: "تأیید برگشت فروشندگان در یک‌ساعته",
			ok: confirm.ok && inZone,
			detail: confirm.ok && inZone ? confirm.reasons.join(" و ") : confirm.reasons.length > 0 ? `${confirm.reasons.join(" و ")} دیده شده، ولی هنوز معیار برگشت به ناحیه کامل نیست` : "پوشای نزولی، ستاره دنباله‌دار، یا شکست کندل خریدار هنوز دیده نشده"
		},
		{
			id: "risk",
			label: "حد ضرر بالای سقف معتبر و سود حداقل دو برابر",
			ok: ready,
			detail: plan ? `حد ضرر ${fmt(plan.stop)} بالای آخرین سقف · ریسک ${plan.riskPercent.toFixed(1)}٪ · حد سود ${fmt(plan.takeProfit)} (${plan.riskReward.toFixed(1)}R)` : "بدون ناحیه معتبر، سقف حد ضرر مشخص نیست"
		}
	];
	const statusLabel = status === "ready" ? "آماده فروش" : status === "watch" ? "چشم‌انتظار تأیید" : "روند نزولی، دور از مقاومت";
	const score = (status === "ready" ? 80 : status === "watch" ? 48 : 18) + (inZone ? 12 : near ? 6 : 0) + Math.min(8, ticker.quoteVolume > 0 ? Math.log10(ticker.quoteVolume) : 0);
	return {
		symbol: ticker.symbol,
		base: ticker.base,
		price,
		changePercent: ticker.changePercent,
		quoteVolume: ticker.quoteVolume,
		trend: "bearish",
		trendDetail: trendInfo.detail,
		status,
		statusLabel,
		side: "short",
		zones: zones.slice(-5),
		activeZone: zone,
		trendline,
		entry: plan && (status === "ready" || status === "watch") ? price : null,
		stop: plan && (status === "ready" || status === "watch") ? plan.stop : null,
		takeProfit: plan && (status === "ready" || status === "watch") ? plan.takeProfit : null,
		riskReward: plan && (status === "ready" || status === "watch") ? plan.riskReward : null,
		riskPercent: plan && (status === "ready" || status === "watch") ? plan.riskPercent : null,
		distancePercent,
		atZone: inZone,
		targetKind: plan?.targetKind ?? null,
		confirmations: confirm.reasons,
		checks,
		notes,
		score,
		h4,
		h1,
		error: null
	};
}
function longPlan(h4, zone, highs, price, atr) {
	let structure = zone.low;
	for (let i = zone.startIndex; i < h4.length; i++) {
		const c = h4[i];
		if (c.low < structure && c.close >= zone.low) structure = c.low;
	}
	const stop = structure - Math.max(atr * .2, structure * .0015);
	const risk = price - stop;
	if (!(risk > 0)) return null;
	const structural = highs.map((h) => h.price).filter((level) => {
		const r = (level - price) / risk;
		return r >= 2 && r <= 4.5;
	}).sort((a, b) => a - b)[0];
	const takeProfit = structural ?? price + risk * 2;
	return {
		stop,
		takeProfit,
		riskReward: (takeProfit - price) / risk,
		riskPercent: risk / price * 100,
		targetKind: structural ? "structure" : "minimum"
	};
}
function shortPlan(h4, zone, lows, price, atr) {
	let structure = zone.high;
	for (let i = zone.startIndex; i < h4.length; i++) {
		const c = h4[i];
		if (c.high > structure && c.close <= zone.high) structure = c.high;
	}
	const stop = structure + Math.max(atr * .2, structure * .0015);
	const risk = stop - price;
	if (!(risk > 0)) return null;
	const structural = lows.map((l) => l.price).filter((level) => {
		const r = (price - level) / risk;
		return r >= 2 && r <= 4.5;
	}).sort((a, b) => b - a)[0];
	const takeProfit = structural ?? price - risk * 2;
	return {
		stop,
		takeProfit,
		riskReward: (price - takeProfit) / risk,
		riskPercent: risk / price * 100,
		targetKind: structural ? "structure" : "minimum"
	};
}
function excursion(candles, zone, dir) {
	let extreme = dir === "up" ? zone.high : zone.low;
	for (let i = zone.endIndex; i < candles.length; i++) extreme = dir === "up" ? Math.max(extreme, candles[i].high) : Math.min(extreme, candles[i].low);
	const span = dir === "up" ? extreme - zone.low : zone.high - extreme;
	return {
		extreme,
		span
	};
}
function reversal(candles, side) {
	const reasons = [];
	if (candles.length < 24) return {
		ok: false,
		reasons
	};
	const c = candles[candles.length - 1];
	const p = candles[candles.length - 2];
	const series = ema(candles.map((x) => x.close), 21);
	const emaNow = series[series.length - 1];
	const emaPrev = series[series.length - 2];
	const body = Math.abs(c.close - c.open);
	const lower = Math.min(c.open, c.close) - c.low;
	const upper = c.high - Math.max(c.open, c.close);
	const range = Math.max(c.high - c.low, 0);
	const meaningful = c.close > 0 && range / c.close >= .0012;
	const prevBody = Math.abs(p.close - p.open);
	if (side === "long") {
		const bullish = c.close > c.open && (range === 0 || body > range * .12);
		const engulf = p.close < p.open && c.close > c.open && c.close >= p.open && c.open <= p.close && body >= prevBody * .8;
		if (engulf) reasons.push("پوشای صعودی");
		if (meaningful && lower >= Math.max(body, range * .08) * 2 && lower > upper * 1.25 && c.close >= c.low + range * .55) reasons.push("چکش");
		if (bullish && p.close < p.open && c.close > p.high && Number.isFinite(emaNow) && c.close > emaNow && !engulf) reasons.push("شکست سقف کندل فروشنده");
		if (bullish && Number.isFinite(emaPrev) && Number.isFinite(emaNow) && p.close < emaPrev && c.close > emaNow && !reasons.includes("بازپس‌گیری میانگین ۲۱")) reasons.push("بازپس‌گیری میانگین ۲۱");
		return {
			ok: reasons.length > 0,
			reasons
		};
	}
	const bearish = c.close < c.open && (range === 0 || body > range * .12);
	const engulf = p.close > p.open && c.close < c.open && c.close <= p.open && c.open >= p.close && body >= prevBody * .8;
	if (engulf) reasons.push("پوشای نزولی");
	if (meaningful && upper >= Math.max(body, range * .08) * 2 && upper > lower * 1.25 && c.close <= c.high - range * .55) reasons.push("ستاره دنباله‌دار");
	if (bearish && p.close > p.open && c.close < p.low && Number.isFinite(emaNow) && c.close < emaNow && !engulf) reasons.push("شکست کف کندل خریدار");
	if (bearish && Number.isFinite(emaPrev) && Number.isFinite(emaNow) && p.close > emaPrev && c.close < emaNow) reasons.push("از دست دادن میانگین ۲۱");
	return {
		ok: reasons.length > 0,
		reasons
	};
}
function classifyTrend(candles, lows, highs) {
	const closes = candles.map((c) => c.close);
	const e20 = ema(closes, 20);
	const e50 = ema(closes, 50);
	const i = candles.length - 1;
	const upEma = e20[i] > e50[i] && closes[i] > e50[i];
	const downEma = e20[i] < e50[i] && closes[i] < e50[i];
	const sl = lows.slice(-3);
	const sh = highs.slice(-3);
	const higherLows = sl.length >= 2 && sl[sl.length - 1].price > sl[sl.length - 2].price;
	const lowerLows = sl.length >= 2 && sl[sl.length - 1].price < sl[sl.length - 2].price;
	const higherHighs = sh.length >= 2 && sh[sh.length - 1].price > sh[sh.length - 2].price;
	const lowerHighs = sh.length >= 2 && sh[sh.length - 1].price < sh[sh.length - 2].price;
	const rs = relativeSlope(candles, 36);
	if (upEma && higherLows && rs > 0) return {
		trend: "bullish",
		detail: "کف‌های بالاتر و میانگین ۲۰ بالای میانگین ۵۰"
	};
	if (downEma && lowerHighs && rs < 0) return {
		trend: "bearish",
		detail: "سقف‌های پایین‌تر و میانگین ۲۰ زیر میانگین ۵۰"
	};
	if (higherLows && higherHighs && closes[i] > e50[i]) return {
		trend: "bullish",
		detail: "ساختار چهارساعته سقف و کف بالاتر می‌سازد"
	};
	if (lowerHighs && lowerLows && closes[i] < e50[i]) return {
		trend: "bearish",
		detail: "ساختار چهارساعته سقف و کف پایین‌تر می‌سازد"
	};
	if (upEma && rs > 45e-5 && !lowerHighs) return {
		trend: "bullish",
		detail: "شیب قیمت مثبت است و بالای میانگین ۵۰ مانده"
	};
	if (downEma && rs < -45e-5 && !higherLows) return {
		trend: "bearish",
		detail: "شیب قیمت منفی است و زیر میانگین ۵۰ مانده"
	};
	return {
		trend: "range",
		detail: "میانگین‌ها و سقف و کف چهارساعته هم‌جهت نیستند"
	};
}
function demandZones(candles, lows, atr) {
	const zones = [];
	let id = 1;
	for (const low of lows) {
		const zone = zoneFromBase(candles, low.index, atr, "demand", id);
		if (!zone) continue;
		let broken = false;
		for (let i = zone.endIndex + 1; i < candles.length; i++) if (candles[i].close < zone.low) {
			broken = true;
			break;
		}
		if (broken) continue;
		let peak = zone.high;
		for (let i = zone.endIndex; i < Math.min(candles.length, zone.endIndex + 18); i++) peak = Math.max(peak, candles[i].high);
		if (peak < zone.high + atr * .9) continue;
		zones.push(zone);
		id += 1;
	}
	return zones;
}
function supplyZones(candles, highs, atr) {
	const zones = [];
	let id = 1;
	for (const high of highs) {
		const zone = zoneFromBase(candles, high.index, atr, "supply", id);
		if (!zone) continue;
		let broken = false;
		for (let i = zone.endIndex + 1; i < candles.length; i++) if (candles[i].close > zone.high) {
			broken = true;
			break;
		}
		if (broken) continue;
		let trough = zone.low;
		for (let i = zone.endIndex; i < Math.min(candles.length, zone.endIndex + 18); i++) trough = Math.min(trough, candles[i].low);
		if (trough > zone.low - atr * .9) continue;
		zones.push(zone);
		id += 1;
	}
	return zones;
}
function zoneFromBase(candles, pivot, atr, kind, id) {
	if (!(atr > 0) || pivot < 1 || pivot >= candles.length - 2) return null;
	let from = pivot;
	const left = Math.max(0, pivot - 8);
	for (let i = pivot - 1; i >= left; i--) {
		if (candles[i].high - candles[i].low > atr * 1.7) break;
		if (kind === "demand" && candles[i].low < candles[pivot].low - atr * .85) break;
		if (kind === "supply" && candles[i].high > candles[pivot].high + atr * .85) break;
		from = i;
	}
	let to = pivot;
	const right = Math.min(candles.length - 1, pivot + 4);
	for (let i = pivot + 1; i <= right; i++) {
		if (kind === "demand" && candles[i].close > candles[pivot].low + atr * .95) break;
		if (kind === "supply" && candles[i].close < candles[pivot].high - atr * .95) break;
		to = i;
	}
	let zLow = 1e400;
	let zHigh = 0;
	for (let i = from; i <= to; i++) {
		zLow = Math.min(zLow, candles[i].low);
		zHigh = Math.max(zHigh, candles[i].high);
	}
	if (!Number.isFinite(zLow) || zHigh <= zLow) return null;
	const cap = atr * 1.7;
	if (zHigh - zLow > cap) {
		if (kind === "demand") zHigh = zLow + cap;
		else zLow = zHigh - cap;
	}
	if ((zHigh - zLow) / candles[pivot].close < .0035) return null;
	const endIndex = Math.min(candles.length - 1, Math.max(to + 2, from + 6));
	return {
		id,
		kind,
		low: zLow,
		high: zHigh,
		timeStart: candles[from].time,
		timeEnd: candles[endIndex].time,
		startIndex: from,
		endIndex
	};
}
function dedupeZones(zones) {
	const sorted = [...zones].sort((a, b) => a.low - b.low || a.startIndex - b.startIndex);
	const out = [];
	for (const zone of sorted) {
		const prev = out[out.length - 1];
		if (!prev) {
			out.push(zone);
			continue;
		}
		if (Math.min(prev.high, zone.high) - Math.max(prev.low, zone.low) > Math.min(prev.high - prev.low, zone.high - zone.low) * .45) {
			if (zone.startIndex > prev.startIndex) out[out.length - 1] = zone;
			continue;
		}
		out.push(zone);
	}
	return out.sort((a, b) => a.startIndex - b.startIndex);
}
function pickDemand(zones, price) {
	let best = null;
	let bestDist = 1e400;
	for (const zone of zones) {
		if (price < zone.low) continue;
		const dist = price <= zone.high ? 0 : price - zone.high;
		if (dist < bestDist - 1e-12 || Math.abs(dist - bestDist) < 1e-12 && zone.startIndex > (best?.startIndex ?? -1)) {
			best = zone;
			bestDist = dist;
		}
	}
	return best;
}
function pickSupply(zones, price) {
	let best = null;
	let bestDist = 1e400;
	for (const zone of zones) {
		if (price > zone.high) continue;
		const dist = price >= zone.low ? 0 : zone.low - price;
		if (dist < bestDist - 1e-12 || Math.abs(dist - bestDist) < 1e-12 && zone.startIndex > (best?.startIndex ?? -1)) {
			best = zone;
			bestDist = dist;
		}
	}
	return best;
}
function findPivots(candles, wing) {
	const highs = [];
	const lows = [];
	for (let i = wing; i < candles.length - wing; i++) {
		let isHigh = true;
		let isLow = true;
		for (let j = i - wing; j <= i + wing; j++) {
			if (j === i) continue;
			if (candles[j].high > candles[i].high) isHigh = false;
			if (candles[j].low < candles[i].low) isLow = false;
		}
		if (isHigh) highs.push({
			index: i,
			price: candles[i].high,
			time: candles[i].time
		});
		if (isLow) lows.push({
			index: i,
			price: candles[i].low,
			time: candles[i].time
		});
	}
	return {
		highs,
		lows
	};
}
function lineThrough(points, direction) {
	if (points.length < 2) return null;
	const fit = fitLine(points);
	if (!fit) return null;
	if (direction === "up" && fit.m <= 0) {
		for (let i = points.length - 1; i > 0; i--) if (points[i].price > points[i - 1].price) return fitLine([points[i - 1], points[i]]);
		return null;
	}
	if (direction === "down" && fit.m >= 0) {
		for (let i = points.length - 1; i > 0; i--) if (points[i].price < points[i - 1].price) return fitLine([points[i - 1], points[i]]);
		return null;
	}
	return fit;
}
function fitLine(points) {
	const n = points.length;
	if (n < 2) return null;
	const origin = points[0].time;
	let sx = 0;
	let sy = 0;
	let sxy = 0;
	let sx2 = 0;
	for (const point of points) {
		const x = point.time - origin;
		sx += x;
		sy += point.price;
		sxy += x * point.price;
		sx2 += x * x;
	}
	const den = n * sx2 - sx * sx;
	if (den === 0) return null;
	const m = (n * sxy - sx * sy) / den;
	const b = (sy - m * sx) / n - m * origin;
	if (!Number.isFinite(m) || !Number.isFinite(b)) return null;
	return {
		m,
		b
	};
}
function ema(values, period) {
	const out = new Array(values.length).fill(NaN);
	if (values.length < period) return out;
	const k = 2 / (period + 1);
	let prev = 0;
	for (let i = 0; i < period; i++) prev += values[i];
	prev /= period;
	out[period - 1] = prev;
	for (let i = period; i < values.length; i++) {
		prev = values[i] * k + prev * (1 - k);
		out[i] = prev;
	}
	return out;
}
function relativeSlope(candles, length) {
	const slice = candles.slice(-length);
	if (slice.length < 8) return 0;
	const n = slice.length;
	let sx = 0;
	let sy = 0;
	let sxy = 0;
	let sx2 = 0;
	for (let i = 0; i < n; i++) {
		const y = slice[i].close;
		sx += i;
		sy += y;
		sxy += i * y;
		sx2 += i * i;
	}
	const den = n * sx2 - sx * sx;
	if (den === 0) return 0;
	const m = (n * sxy - sx * sy) / den;
	const price = slice[n - 1].close;
	return price === 0 ? 0 : m / price;
}
function averageTrueRange(candles, period) {
	if (candles.length < 2) return 0;
	const trs = [];
	for (let i = 1; i < candles.length; i++) {
		const cur = candles[i];
		const prev = candles[i - 1].close;
		trs.push(Math.max(cur.high - cur.low, Math.abs(cur.high - prev), Math.abs(cur.low - prev)));
	}
	if (trs.length < period) return trs.reduce((a, b) => a + b, 0) / trs.length;
	let value = 0;
	for (let i = 0; i < period; i++) value += trs[i];
	value /= period;
	for (let i = period; i < trs.length; i++) value = (value * (period - 1) + trs[i]) / period;
	return value;
}
function hitsZone(candle, zone, pad) {
	return candle.low <= zone.high + pad && candle.high >= zone.low - pad * .2;
}
function failedChecks(detail) {
	return [
		{
			id: "trend",
			label: "تعیین روند در چهارساعته",
			ok: false,
			detail
		},
		{
			id: "pullback",
			label: "برگشت به ناحیه",
			ok: false,
			detail: "داده کافی نیست"
		},
		{
			id: "confirm",
			label: "تأیید در یک‌ساعته",
			ok: false,
			detail: "داده کافی نیست"
		},
		{
			id: "risk",
			label: "حد ضرر و حد سود",
			ok: false,
			detail: "داده کافی نیست"
		}
	];
}
function fmt(value) {
	const abs = Math.abs(value);
	const digits = abs >= 100 ? 2 : abs >= 1 ? 4 : abs >= .01 ? 6 : 8;
	return value.toLocaleString("en-US", { maximumFractionDigits: digits });
}
export { parseKlines as n, analyzePair as t };
