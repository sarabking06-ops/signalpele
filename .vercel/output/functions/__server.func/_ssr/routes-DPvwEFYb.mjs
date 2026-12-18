import { r as __toESM } from "../_runtime.mjs";
import { d as require_jsx_runtime, f as require_react } from "../_libs/@tanstack/react-router+[...].mjs";
import { a as Check, i as RefreshCw, r as Search, t as X } from "../_libs/lucide-react.mjs";
import { n as TSS_SERVER_FUNCTION, r as getServerFnById, t as createServerFn } from "./ssr.mjs";
import { t as analyzePair } from "./strategy-xdXvpZQU.mjs";
// node_modules/.nitro/vite/services/ssr/assets/routes-DPvwEFYb.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function formatPrice(value) {
	if (!Number.isFinite(value)) return "—";
	const abs = Math.abs(value);
	const digits = abs >= 1e3 ? 2 : abs >= 100 ? 2 : abs >= 1 ? 3 : abs >= .1 ? 4 : abs >= .01 ? 5 : abs >= 1e-4 ? 6 : 8;
	return value.toLocaleString("en-US", { maximumFractionDigits: digits });
}
function formatPercent(value) {
	if (!Number.isFinite(value)) return "—";
	return `${value > 0 ? "+" : ""}${value.toLocaleString("en-US", {
		minimumFractionDigits: 2,
		maximumFractionDigits: 2
	})}%`;
}
function formatQuote(value) {
	if (!Number.isFinite(value)) return "—";
	if (value >= 1e9) return `${(value / 1e9).toFixed(1)}B`;
	if (value >= 1e6) return `${(value / 1e6).toFixed(1)}M`;
	return `${(value / 1e3).toFixed(0)}K`;
}
function formatRr(value) {
	if (!Number.isFinite(value)) return "—";
	return `1:${value >= 10 ? value.toFixed(0) : value.toFixed(1)}`;
}
var TONE = {
	entry: "var(--color-blue)",
	stop: "var(--color-down)",
	target: "var(--color-up)"
};
function CandleChart({ candles, zones, active, trendline, levels, markTime, compact = false, label }) {
	const view = candles.slice(compact ? -64 : -96);
	if (view.length < 2) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
		className: "px-3 py-6 text-sm text-muted",
		children: "کندل کافی برای نمودار نیست."
	});
	const width = 640;
	const height = compact ? 168 : 292;
	const padL = 10;
	const padT = 12;
	const padB = 24;
	const plotW = 562;
	const plotH = height - padT - padB;
	const t0 = view[0].time;
	const t1 = view[view.length - 1].time;
	let min = 1e400;
	let max = -1e400;
	for (const candle of view) {
		min = Math.min(min, candle.low);
		max = Math.max(max, candle.high);
	}
	const mid = (min + max) / 2 || 1;
	if (active && active.low > mid * .8 && active.high < mid * 1.2) {
		min = Math.min(min, active.low);
		max = Math.max(max, active.high);
	}
	for (const level of levels) if (level.price > mid * .86 && level.price < mid * 1.16) {
		min = Math.min(min, level.price);
		max = Math.max(max, level.price);
	}
	const span = max - min || mid * .02;
	min -= span * .08;
	max += span * .1;
	const xAt = (time) => padL + (time - t0) / (t1 - t0 || 1) * plotW;
	const yAt = (price) => padT + (max - price) / (max - min) * plotH;
	const slot = plotW / view.length;
	const ticks = [
		0,
		1,
		2,
		3
	].map((i) => max - (max - min) * i / 3);
	const times = [
		view[0],
		view[Math.floor(view.length / 2)],
		view[view.length - 1]
	];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
		viewBox: `0 0 ${width} ${height}`,
		className: "h-auto w-full overflow-hidden",
		style: { direction: "ltr" },
		role: "img",
		"aria-label": label,
		children: [
			ticks.map((tick) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("g", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("line", {
				x1: padL,
				x2: 572,
				y1: yAt(tick),
				y2: yAt(tick),
				stroke: "var(--color-line)"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("text", {
				x: 634,
				y: yAt(tick) + 4,
				textAnchor: "end",
				fill: "var(--color-muted)",
				fontSize: "11",
				fontFamily: "var(--font-mono)",
				children: formatPrice(tick)
			})] }, tick)),
			zones.map((zone) => {
				const x1 = Math.max(padL, Math.min(572, xAt(zone.timeStart)));
				const rawX2 = zone.id === active?.id ? 572 : xAt(zone.timeEnd);
				const x2 = Math.max(x1 + 8, Math.min(572, rawX2));
				const y = yAt(zone.high);
				const boxH = Math.max(2, yAt(zone.low) - y);
				const on = zone.id === active?.id;
				return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("g", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: x1,
					y,
					width: x2 - x1,
					height: boxH,
					fill: "var(--color-blue)",
					fillOpacity: on ? .16 : .07,
					stroke: "var(--color-blue)",
					strokeOpacity: on ? .95 : .4
				}), on ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("line", {
					x1,
					x2,
					y1: y + boxH / 2,
					y2: y + boxH / 2,
					stroke: "var(--color-blue)",
					strokeDasharray: "4 3",
					strokeOpacity: .85
				}) : null] }, `${zone.kind}-${zone.id}-${zone.timeStart}`);
			}),
			view.map((candle, index) => {
				const x = padL + slot * index + slot / 2;
				const up = candle.close >= candle.open;
				const bodyTop = Math.min(yAt(candle.open), yAt(candle.close));
				const bodyH = Math.max(1, Math.abs(yAt(candle.close) - yAt(candle.open)));
				const marked = markTime === candle.time;
				return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("g", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("line", {
					x1: x,
					x2: x,
					y1: yAt(candle.high),
					y2: yAt(candle.low),
					stroke: "var(--color-candle)",
					strokeWidth: "1"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: x - Math.max(1.1, slot * .3),
					y: bodyTop,
					width: Math.max(2.2, slot * .6),
					height: bodyH,
					fill: up ? "var(--color-candle)" : "var(--color-surface)",
					stroke: marked ? "var(--color-blue)" : "var(--color-candle)",
					strokeWidth: marked ? 1.6 : 1
				})] }, candle.time);
			}),
			trendline ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("line", {
				x1: padL,
				y1: yAt(trendline.m * t0 + trendline.b),
				x2: 572,
				y2: yAt(trendline.m * t1 + trendline.b),
				stroke: "var(--color-ink)",
				strokeWidth: "1.6"
			}) : null,
			levels.map((level) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("g", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("line", {
				x1: padL,
				x2: 572,
				y1: yAt(level.price),
				y2: yAt(level.price),
				stroke: TONE[level.tone],
				strokeDasharray: level.tone === "entry" ? "0" : "5 4",
				strokeWidth: "1.25"
			}) }, level.tone)),
			times.map((candle) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("text", {
				x: xAt(candle.time),
				y: height - 6,
				textAnchor: "middle",
				fill: "var(--color-muted)",
				fontSize: "11",
				fontFamily: "var(--font-sans)",
				children: new Intl.DateTimeFormat("fa-IR", {
					month: "short",
					day: "numeric"
				}).format(candle.time)
			}, candle.time))
		]
	});
}
var createSsrRpc = (functionId) => {
	const url = "/_serverFn/" + functionId;
	const serverFnMeta = { id: functionId };
	const fn = async (...args) => {
		return (await getServerFnById(functionId, { origin: "server" }))(...args);
	};
	return Object.assign(fn, {
		url,
		serverFnMeta,
		[TSS_SERVER_FUNCTION]: true
	});
};
var SYMBOL = /^[A-Z0-9]{5,20}$/;
var fetchUniverse = createServerFn({ method: "GET" }).handler(createSsrRpc("15891fbdf9919dfba88ffddd30091692986afccfd35e3fce811aaa4a6caa50af"));
var loadBatch = createServerFn({ method: "POST" }).validator((input) => {
	const symbols = input?.symbols;
	if (!Array.isArray(symbols) || symbols.length === 0 || symbols.length > 6) throw new Error("درخواست نامعتبر است");
	const clean = [];
	for (const symbol of symbols) {
		if (typeof symbol !== "string" || !SYMBOL.test(symbol) || !symbol.endsWith("USDT")) throw new Error("نماد نامعتبر است");
		clean.push(symbol);
	}
	return { symbols: clean };
}).handler(createSsrRpc("54ec7819b93379d108cb5ebb57350e7a5bc0fd7e64183bea20d047d2faddb364"));
var RULES = [
	{
		n: "۱",
		title: "روند چهارساعته",
		body: "صعودی یا نزولی، از سقف‌ها، کف‌ها و میانگین‌ها"
	},
	{
		n: "۲",
		title: "اصلاح تا ناحیه",
		body: "صعود: برگشت به حمایت. نزول: برگشت به مقاومت"
	},
	{
		n: "۳",
		title: "تأیید یک‌ساعته",
		body: "پوشا، چکش یا ستاره، یا شکست کندل مخالف"
	},
	{
		n: "۴",
		title: "ضرر و سود",
		body: "حد ضرر پشت آخرین کف یا سقف معتبر. سود حداقل ۲ برابر"
	}
];
var FILTERS = [
	{
		id: "all",
		label: "همه"
	},
	{
		id: "ready",
		label: "آماده ورود"
	},
	{
		id: "watch",
		label: "چشم‌انتظار"
	},
	{
		id: "bullish",
		label: "صعودی"
	},
	{
		id: "bearish",
		label: "نزولی"
	}
];
function Scanner() {
	const [runId, setRunId] = (0, import_react.useState)(0);
	const [phase, setPhase] = (0, import_react.useState)("list");
	const [error, setError] = (0, import_react.useState)(null);
	const [rows, setRows] = (0, import_react.useState)([]);
	const [total, setTotal] = (0, import_react.useState)(100);
	const [done, setDone] = (0, import_react.useState)(0);
	const [cursor, setCursor] = (0, import_react.useState)("");
	const [finishedAt, setFinishedAt] = (0, import_react.useState)(null);
	const [filter, setFilter] = (0, import_react.useState)("all");
	const [query, setQuery] = (0, import_react.useState)("");
	const [selected, setSelected] = (0, import_react.useState)(null);
	const detailRef = (0, import_react.useRef)(null);
	(0, import_react.useEffect)(() => {
		let cancelled = false;
		async function run() {
			setPhase("list");
			setError(null);
			setDone(0);
			setCursor("");
			setFinishedAt(null);
			try {
				const universe = await fetchUniverse();
				if (cancelled) return;
				setTotal(universe.length);
				const acc = [];
				setPhase("scan");
				for (let i = 0; i < universe.length; i += 5) {
					if (cancelled) return;
					const slice = universe.slice(i, i + 5);
					setCursor(slice.map((item) => item.base).join("، "));
					setDone(i);
					const batch = await loadSlice(slice);
					if (cancelled) return;
					for (const row of batch) {
						const ticker = slice.find((item) => item.symbol === row.symbol);
						if (!ticker) continue;
						acc.push(analyzePair(ticker, row.h4, row.h1, row.error));
					}
					setRows([...acc].sort(bySetup));
				}
				if (cancelled) return;
				setDone(universe.length);
				setCursor("");
				setFinishedAt(new Intl.DateTimeFormat("fa-IR", {
					hour: "2-digit",
					minute: "2-digit"
				}).format(/* @__PURE__ */ new Date()));
				setPhase("done");
			} catch (cause) {
				if (cancelled) return;
				setPhase("error");
				setError(cause instanceof Error ? cause.message : "اسکن بازار ناموفق بود");
			}
		}
		run();
		return () => {
			cancelled = true;
		};
	}, [runId]);
	(0, import_react.useEffect)(() => {
		if (rows.length === 0) return;
		if (selected && rows.some((row) => row.symbol === selected)) return;
		const pick = rows.find((row) => row.status === "ready") ?? rows.find((row) => row.status === "watch") ?? rows[0];
		setSelected(pick.symbol);
	}, [rows, selected]);
	const counts = (0, import_react.useMemo)(() => ({
		ready: rows.filter((row) => row.status === "ready").length,
		watch: rows.filter((row) => row.status === "watch").length,
		bullish: rows.filter((row) => row.trend === "bullish").length,
		bearish: rows.filter((row) => row.trend === "bearish").length
	}), [rows]);
	const visible = (0, import_react.useMemo)(() => {
		const q = query.trim().toUpperCase();
		return rows.filter((row) => {
			if (filter === "ready" && row.status !== "ready") return false;
			if (filter === "watch" && row.status !== "watch") return false;
			if (filter === "bullish" && row.trend !== "bullish") return false;
			if (filter === "bearish" && row.trend !== "bearish") return false;
			if (q && !row.base.includes(q) && !row.symbol.includes(q)) return false;
			return true;
		});
	}, [
		rows,
		filter,
		query
	]);
	const current = rows.find((row) => row.symbol === selected) ?? null;
	const scanning = phase === "list" || phase === "scan";
	const progress = total === 0 ? 0 : Math.min(100, Math.round(done / total * 100));
	function choose(symbol) {
		setSelected(symbol);
		if (window.innerWidth >= 1024) return;
		const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
		detailRef.current?.scrollIntoView({
			behavior,
			block: "start"
		});
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "min-h-screen",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("header", {
			className: "sticky top-0 z-10 border-b border-line bg-surface",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "grid grid-cols-3 items-end gap-0.5",
						"aria-hidden": "true",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "h-2 w-2 border border-blue bg-blue-soft" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "h-3 w-2 border border-blue bg-blue-soft" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "h-4 w-2 border border-blue bg-blue-soft" })
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-lg font-semibold leading-tight",
						children: "پله"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-muted",
						children: "اسکنر حمایت و مقاومت در جهت روند"
					})] })]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					className: "inline-flex h-11 items-center gap-2 rounded-md bg-blue px-3 text-sm text-surface disabled:opacity-50",
					onClick: () => {
						setRows([]);
						setSelected(null);
						setRunId((value) => value + 1);
					},
					disabled: scanning,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: `size-4 ${scanning ? "motion-safe:animate-spin" : ""}` }), scanning ? "در حال اسکن" : "اسکن دوباره"]
				})]
			})
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
			className: "mx-auto flex max-w-6xl flex-col gap-4 px-4 py-4",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
					className: "grid gap-2 sm:grid-cols-2 lg:grid-cols-4",
					children: RULES.map((rule) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
						className: "rounded-md border border-line bg-surface px-3 py-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-blue",
								children: rule.n
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "mt-1 text-sm font-semibold",
								children: rule.title
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-1 text-sm text-muted",
								children: rule.body
							})
						]
					}, rule.n))
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "rounded-md border border-line bg-surface p-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-end justify-between gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-sm text-muted",
							"aria-live": "polite",
							children: [
								phase === "list" && "فهرست ۱۰۰ ارز پرتراکنش اسپات در حال دریافت است",
								phase === "scan" && `بررسی ${done} از ${total}${cursor ? ` · ${cursor}` : ""}`,
								phase === "done" && `${rows.length} ارز بررسی شد${finishedAt ? ` · ${finishedAt}` : ""} · آماده ${counts.ready} · چشم‌انتظار ${counts.watch}`,
								phase === "error" && (error ?? "خطا در دریافت بازار")
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "mt-2 h-1.5 w-56 overflow-hidden rounded-full bg-inset",
							role: "progressbar",
							"aria-valuemin": 0,
							"aria-valuemax": 100,
							"aria-valuenow": progress,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "h-full bg-blue",
								style: { width: `${progress}%` }
							})
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dl", {
							className: "flex gap-4 font-mono text-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
								className: "text-xs text-muted",
								children: "صعودی"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", { children: counts.bullish })] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
								className: "text-xs text-muted",
								children: "نزولی"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", { children: counts.bearish })] })]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-3 flex flex-col gap-2 sm:flex-row sm:items-center",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex flex-wrap gap-1",
							children: FILTERS.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								"aria-pressed": filter === item.id,
								className: `h-11 rounded-md px-3 text-sm ${filter === item.id ? "bg-ink text-surface" : "bg-inset text-ink"}`,
								onClick: () => setFilter(item.id),
								children: item.label
							}, item.id))
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "flex h-11 min-w-0 flex-1 items-center gap-2 rounded-md border border-line bg-inset px-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "size-4 shrink-0 text-muted" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "sr-only",
									children: "جستجوی نماد"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									value: query,
									onChange: (event) => setQuery(event.target.value),
									placeholder: "نماد، مثل BTC",
									className: "w-full bg-transparent text-sm outline-none placeholder:text-muted",
									dir: "ltr"
								})
							]
						})]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "grid items-start gap-4 lg:grid-cols-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "order-2 flex flex-col gap-2 lg:order-1",
						children: visible.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "rounded-md border border-line bg-surface px-3 py-8 text-center text-sm text-muted",
							children: rows.length === 0 ? "هنوز نتیجه‌ای نرسیده." : "با این فیلتر ارزی نیست."
						}) : visible.map((row) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => choose(row.symbol),
							className: `rounded-md border px-3 py-3 text-start ${row.symbol === selected ? "border-blue bg-blue-soft" : "border-line bg-surface"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-start justify-between gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-mono text-base font-semibold",
											dir: "ltr",
											children: row.base
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: `rounded-md px-2 py-0.5 text-xs ${statusTone(row.status)}`,
											children: row.statusLabel
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "mt-1 text-sm text-muted",
										children: [
											trendName(row.trend),
											" · ",
											placeLine(row)
										]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									dir: "ltr",
									className: "shrink-0 text-left",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-mono text-sm",
										children: formatPrice(row.price)
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: `font-mono text-xs ${row.changePercent >= 0 ? "text-up" : "text-down"}`,
										children: formatPercent(row.changePercent)
									})]
								})]
							}), row.entry != null && row.stop != null && row.takeProfit != null && row.riskReward != null ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dl", {
								dir: "ltr",
								className: "mt-3 grid grid-cols-3 gap-2 text-left font-mono text-xs",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
										className: "text-muted",
										children: "ورود"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", { children: formatPrice(row.entry) })] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
										className: "text-down",
										children: "حد ضرر"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", { children: formatPrice(row.stop) })] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
										className: "text-up",
										children: "حد سود"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dd", { children: [
										formatPrice(row.takeProfit),
										" · ",
										formatRr(row.riskReward)
									] })] })
								]
							}) : null]
						}, row.symbol))
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("aside", {
						ref: detailRef,
						className: "order-1 scroll-mt-24 lg:sticky lg:top-24 lg:order-2",
						children: current ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Detail, {
							row: current,
							quote: formatQuote(current.quoteVolume)
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "rounded-md border border-line bg-surface px-3 py-8 text-sm text-muted",
							children: "با شروع اسکن، نمودار خط روند و پله‌های حمایت یا مقاومت اینجا می‌آید."
						})
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "pb-6 text-xs leading-relaxed text-muted",
					children: "سفارش نمی‌گذارد و توصیه خرید یا فروش نیست. روند از کندل بسته‌شده چهارساعته خوانده می‌شود، ناحیه‌ها پله‌های حمایت یا مقاومتِ شکسته‌نشده‌اند، تأیید روی کندل یک‌ساعته است، حد ضرر پشت آخرین کف یا سقف معتبر همان ناحیه است و حد سود حداقل دو برابر فاصله تا حد ضرر. داده، اسپات بایننس است."
				})
			]
		})]
	});
}
function Detail({ row, quote }) {
	const levels = levelsOf(row);
	const markTime = row.confirmations.length > 0 ? row.h1[row.h1.length - 1]?.time : null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex flex-col gap-3 rounded-md border border-line bg-surface p-3",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-start justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
					className: "font-mono text-xl font-semibold",
					dir: "ltr",
					children: [row.base, /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-sm font-normal text-muted",
						children: " / USDT"
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "mt-1 text-sm text-muted",
					children: [
						trendName(row.trend),
						" · ",
						row.trendDetail || "روند نامشخص",
						" · حجم ",
						quote
					]
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: `rounded-md px-2 py-1 text-xs ${statusTone(row.status)}`,
					children: row.statusLabel
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mb-1 text-xs text-muted",
				children: "چهارساعته · خط روند و پله‌ها"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CandleChart, {
				candles: row.h4,
				zones: row.zones,
				active: row.activeZone,
				trendline: row.trendline,
				levels,
				label: `نمودار چهارساعته ${row.base}`
			})] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mb-1 text-xs text-muted",
				children: "یک‌ساعته · کندل تأیید"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CandleChart, {
				candles: row.h1,
				zones: row.activeZone ? [row.activeZone] : [],
				active: row.activeZone,
				trendline: null,
				levels,
				markTime,
				compact: true,
				label: `نمودار یک‌ساعته ${row.base}`
			})] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
				className: "flex flex-col gap-2",
				children: row.checks.map((check) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
					className: "flex gap-2 text-sm",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: `mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-sm ${check.ok ? "bg-up-soft text-up" : "bg-inset text-muted"}`,
						children: check.ok ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "size-3.5" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "size-3.5" })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "font-medium",
						children: [check.label, ". "]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-muted",
						children: check.detail
					})] })]
				}, check.id))
			}),
			row.notes.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
				className: "flex flex-col gap-1 text-sm text-muted",
				children: row.notes.map((note) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: note }, note))
			}) : null,
			row.targetKind && row.takeProfit != null ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm",
				children: row.targetKind === "structure" ? "حد سود روی سطح ساختاری بعدی است و از دو برابر ریسک بیشتر است." : "حد سود روی حداقل قانون است: دو برابر فاصله ورود تا حد ضرر."
			}) : null
		]
	});
}
function levelsOf(row) {
	const levels = [];
	if (row.entry != null) levels.push({
		price: row.entry,
		label: "ورود",
		tone: "entry"
	});
	if (row.stop != null) levels.push({
		price: row.stop,
		label: "ضرر",
		tone: "stop"
	});
	if (row.takeProfit != null) levels.push({
		price: row.takeProfit,
		label: "سود",
		tone: "target"
	});
	return levels;
}
async function loadSlice(slice) {
	try {
		return await loadBatch({ data: { symbols: slice.map((item) => item.symbol) } });
	} catch (cause) {
		const message = cause instanceof Error ? cause.message : "دریافت کندل ناموفق بود";
		return slice.map((item) => ({
			symbol: item.symbol,
			h4: [],
			h1: [],
			error: message
		}));
	}
}
function bySetup(a, b) {
	const order = {
		ready: 0,
		watch: 1,
		trend: 2,
		none: 3
	};
	if (order[a.status] !== order[b.status]) return order[a.status] - order[b.status];
	if (b.score !== a.score) return b.score - a.score;
	return b.quoteVolume - a.quoteVolume;
}
function statusTone(status) {
	if (status === "ready") return "bg-up-soft text-up";
	if (status === "watch") return "bg-watch-soft text-watch";
	if (status === "trend") return "bg-blue-soft text-blue";
	return "bg-inset text-muted";
}
function trendName(trend) {
	if (trend === "bullish") return "روند صعودی";
	if (trend === "bearish") return "روند نزولی";
	return "بدون روند";
}
function placeLine(row) {
	if (row.error) return "داده ناقص";
	if (!row.activeZone) return row.trend === "range" ? "ناحیه هم‌جهت ندارد" : "ناحیه پله‌ای نیست";
	if (row.atZone || row.distancePercent === 0) return row.side === "short" ? "داخل مقاومت" : "داخل حمایت";
	if (row.distancePercent != null) {
		const target = row.side === "short" ? "تا مقاومت" : "تا حمایت";
		return `${row.distancePercent.toFixed(1)}٪ ${target}`;
	}
	return "بدون ناحیه فعال";
}
function Home() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Scanner, {});
}
export { Home as component };
