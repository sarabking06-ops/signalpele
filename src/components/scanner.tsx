import { useEffect, useMemo, useRef, useState } from "react";
import { Check, RefreshCw, Search, X } from "lucide-react";

import { CandleChart } from "@/components/candle-chart";
import { formatPercent, formatPrice, formatQuote, formatRr } from "@/lib/format";
import { fetchUniverse, loadBatch, type Ticker } from "@/lib/market.functions";
import { analyzePair, type Analysis, type SetupStatus, type Trend } from "@/lib/strategy";

type FilterId = "all" | "ready" | "watch" | "bullish" | "bearish";
type Phase = "list" | "scan" | "done" | "error";

const RULES = [
  { n: "۱", title: "روند چهارساعته", body: "صعودی یا نزولی، از سقف‌ها، کف‌ها و میانگین‌ها" },
  { n: "۲", title: "اصلاح تا ناحیه", body: "صعود: برگشت به حمایت. نزول: برگشت به مقاومت" },
  { n: "۳", title: "تأیید یک‌ساعته", body: "پوشا، چکش یا ستاره، یا شکست کندل مخالف" },
  { n: "۴", title: "ضرر و سود", body: "حد ضرر پشت آخرین کف یا سقف معتبر. سود حداقل ۲ برابر" },
];

const FILTERS: { id: FilterId; label: string }[] = [
  { id: "all", label: "همه" },
  { id: "ready", label: "آماده ورود" },
  { id: "watch", label: "چشم‌انتظار" },
  { id: "bullish", label: "صعودی" },
  { id: "bearish", label: "نزولی" },
];

export function Scanner() {
  const [runId, setRunId] = useState(0);
  const [phase, setPhase] = useState<Phase>("list");
  const [error, setError] = useState<string | null>(null);
  const [rows, setRows] = useState<Analysis[]>([]);
  const [total, setTotal] = useState(100);
  const [done, setDone] = useState(0);
  const [cursor, setCursor] = useState("");
  const [finishedAt, setFinishedAt] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterId>("all");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const detailRef = useRef<HTMLElement>(null);

  useEffect(() => {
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
        const acc: Analysis[] = [];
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
        setFinishedAt(
          new Intl.DateTimeFormat("fa-IR", { hour: "2-digit", minute: "2-digit" }).format(new Date()),
        );
        setPhase("done");
      } catch (cause) {
        if (cancelled) return;
        setPhase("error");
        setError(cause instanceof Error ? cause.message : "اسکن بازار ناموفق بود");
      }
    }
    void run();
    return () => {
      cancelled = true;
    };
  }, [runId]);

  useEffect(() => {
    if (rows.length === 0) return;
    if (selected && rows.some((row) => row.symbol === selected)) return;
    const pick = rows.find((row) => row.status === "ready") ?? rows.find((row) => row.status === "watch") ?? rows[0];
    setSelected(pick.symbol);
  }, [rows, selected]);

  const counts = useMemo(
    () => ({
      ready: rows.filter((row) => row.status === "ready").length,
      watch: rows.filter((row) => row.status === "watch").length,
      bullish: rows.filter((row) => row.trend === "bullish").length,
      bearish: rows.filter((row) => row.trend === "bearish").length,
    }),
    [rows],
  );

  const visible = useMemo(() => {
    const q = query.trim().toUpperCase();
    return rows.filter((row) => {
      if (filter === "ready" && row.status !== "ready") return false;
      if (filter === "watch" && row.status !== "watch") return false;
      if (filter === "bullish" && row.trend !== "bullish") return false;
      if (filter === "bearish" && row.trend !== "bearish") return false;
      if (q && !row.base.includes(q) && !row.symbol.includes(q)) return false;
      return true;
    });
  }, [rows, filter, query]);

  const current = rows.find((row) => row.symbol === selected) ?? null;
  const scanning = phase === "list" || phase === "scan";
  const progress = total === 0 ? 0 : Math.min(100, Math.round((done / total) * 100));

  function choose(symbol: string) {
    setSelected(symbol);
    if (window.innerWidth >= 1024) return;
    const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
    detailRef.current?.scrollIntoView({ behavior, block: "start" });
  }

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-10 border-b border-line bg-surface">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <span className="grid grid-cols-3 items-end gap-0.5" aria-hidden="true">
              <span className="h-2 w-2 border border-blue bg-blue-soft" />
              <span className="h-3 w-2 border border-blue bg-blue-soft" />
              <span className="h-4 w-2 border border-blue bg-blue-soft" />
            </span>
            <div>
              <p className="text-lg font-semibold leading-tight">پله</p>
              <p className="text-xs text-muted">اسکنر حمایت و مقاومت در جهت روند</p>
            </div>
          </div>
          <button
            type="button"
            className="inline-flex h-11 items-center gap-2 rounded-md bg-blue px-3 text-sm text-surface disabled:opacity-50"
            onClick={() => {
              setRows([]);
              setSelected(null);
              setRunId((value) => value + 1);
            }}
            disabled={scanning}
          >
            <RefreshCw className={`size-4 ${scanning ? "motion-safe:animate-spin" : ""}`} />
            {scanning ? "در حال اسکن" : "اسکن دوباره"}
          </button>
        </div>
      </header>

      <main className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-4">
        <section className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {RULES.map((rule) => (
            <article key={rule.n} className="rounded-md border border-line bg-surface px-3 py-3">
              <p className="text-xs text-blue">{rule.n}</p>
              <h2 className="mt-1 text-sm font-semibold">{rule.title}</h2>
              <p className="mt-1 text-sm text-muted">{rule.body}</p>
            </article>
          ))}
        </section>

        <section className="rounded-md border border-line bg-surface p-3">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-sm text-muted" aria-live="polite">
                {phase === "list" && "فهرست ۱۰۰ ارز پرتراکنش اسپات در حال دریافت است"}
                {phase === "scan" && `بررسی ${done} از ${total}${cursor ? ` · ${cursor}` : ""}`}
                {phase === "done" &&
                  `${rows.length} ارز بررسی شد${finishedAt ? ` · ${finishedAt}` : ""} · آماده ${counts.ready} · چشم‌انتظار ${counts.watch}`}
                {phase === "error" && (error ?? "خطا در دریافت بازار")}
              </p>
              <div
                className="mt-2 h-1.5 w-56 overflow-hidden rounded-full bg-inset"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={progress}
              >
                <div className="h-full bg-blue" style={{ width: `${progress}%` }} />
              </div>
            </div>
            <dl className="flex gap-4 font-mono text-sm">
              <div>
                <dt className="text-xs text-muted">صعودی</dt>
                <dd>{counts.bullish}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">نزولی</dt>
                <dd>{counts.bearish}</dd>
              </div>
            </dl>
          </div>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="flex flex-wrap gap-1">
              {FILTERS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={filter === item.id}
                  className={`h-11 rounded-md px-3 text-sm ${filter === item.id ? "bg-ink text-surface" : "bg-inset text-ink"}`}
                  onClick={() => setFilter(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <label className="flex h-11 min-w-0 flex-1 items-center gap-2 rounded-md border border-line bg-inset px-3">
              <Search className="size-4 shrink-0 text-muted" />
              <span className="sr-only">جستجوی نماد</span>
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="نماد، مثل BTC"
                className="w-full bg-transparent text-sm outline-none placeholder:text-muted"
                dir="ltr"
              />
            </label>
          </div>
        </section>

        <section className="grid items-start gap-4 lg:grid-cols-2">
          <div className="flex flex-col gap-2">
            {visible.length === 0 ? (
              <p className="rounded-md border border-line bg-surface px-3 py-8 text-center text-sm text-muted">
                {rows.length === 0 ? "هنوز نتیجه‌ای نرسیده." : "با این فیلتر ارزی نیست."}
              </p>
            ) : (
              visible.map((row) => (
                <button
                  key={row.symbol}
                  type="button"
                  onClick={() => choose(row.symbol)}
                  className={`rounded-md border px-3 py-3 text-start ${
                    row.symbol === selected ? "border-blue bg-blue-soft" : "border-line bg-surface"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-base font-semibold" dir="ltr">
                          {row.base}
                        </span>
                        <span className={`rounded-md px-2 py-0.5 text-xs ${statusTone(row.status)}`}>
                          {row.statusLabel}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-muted">
                        {trendName(row.trend)} · {placeLine(row)}
                      </p>
                    </div>
                    <div dir="ltr" className="shrink-0 text-left">
                      <p className="font-mono text-sm">{formatPrice(row.price)}</p>
                      <p className={`font-mono text-xs ${row.changePercent >= 0 ? "text-up" : "text-down"}`}>
                        {formatPercent(row.changePercent)}
                      </p>
                    </div>
                  </div>
                  {row.entry != null && row.stop != null && row.takeProfit != null && row.riskReward != null ? (
                    <dl dir="ltr" className="mt-3 grid grid-cols-3 gap-2 text-left font-mono text-xs">
                      <div>
                        <dt className="text-muted">ورود</dt>
                        <dd>{formatPrice(row.entry)}</dd>
                      </div>
                      <div>
                        <dt className="text-down">حد ضرر</dt>
                        <dd>{formatPrice(row.stop)}</dd>
                      </div>
                      <div>
                        <dt className="text-up">حد سود</dt>
                        <dd>
                          {formatPrice(row.takeProfit)} · {formatRr(row.riskReward)}
                        </dd>
                      </div>
                    </dl>
                  ) : null}
                </button>
              ))
            )}
          </div>

          <aside ref={detailRef} className="scroll-mt-24 lg:sticky lg:top-24">
            {current ? <Detail row={current} quote={formatQuote(current.quoteVolume)} /> : (
              <div className="rounded-md border border-line bg-surface px-3 py-8 text-sm text-muted">
                با شروع اسکن، نمودار خط روند و پله‌های حمایت یا مقاومت اینجا می‌آید.
              </div>
            )}
          </aside>
        </section>

        <p className="pb-6 text-xs leading-relaxed text-muted">
          سفارش نمی‌گذارد و توصیه خرید یا فروش نیست. روند از کندل بسته‌شده چهارساعته خوانده می‌شود، ناحیه‌ها
          پله‌های حمایت یا مقاومتِ شکسته‌نشده‌اند، تأیید روی کندل یک‌ساعته است، حد ضرر پشت آخرین کف یا سقف
          معتبر همان ناحیه است و حد سود حداقل دو برابر فاصله تا حد ضرر. داده، اسپات بایننس است.
        </p>
      </main>
    </div>
  );
}

function Detail({ row, quote }: { row: Analysis; quote: string }) {
  const levels = levelsOf(row);
  const markTime = row.confirmations.length > 0 ? row.h1[row.h1.length - 1]?.time : null;
  return (
    <div className="flex flex-col gap-3 rounded-md border border-line bg-surface p-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-mono text-xl font-semibold" dir="ltr">
            {row.base}
            <span className="text-sm font-normal text-muted"> / USDT</span>
          </h2>
          <p className="mt-1 text-sm text-muted">
            {trendName(row.trend)} · {row.trendDetail || "روند نامشخص"} · حجم {quote}
          </p>
        </div>
        <span className={`rounded-md px-2 py-1 text-xs ${statusTone(row.status)}`}>{row.statusLabel}</span>
      </div>

      <div>
        <p className="mb-1 text-xs text-muted">چهارساعته · خط روند و پله‌ها</p>
        <CandleChart
          candles={row.h4}
          zones={row.zones}
          active={row.activeZone}
          trendline={row.trendline}
          levels={levels}
          label={`نمودار چهارساعته ${row.base}`}
        />
      </div>
      <div>
        <p className="mb-1 text-xs text-muted">یک‌ساعته · کندل تأیید</p>
        <CandleChart
          candles={row.h1}
          zones={row.activeZone ? [row.activeZone] : []}
          active={row.activeZone}
          trendline={null}
          levels={levels}
          markTime={markTime}
          compact
          label={`نمودار یک‌ساعته ${row.base}`}
        />
      </div>

      <ul className="flex flex-col gap-2">
        {row.checks.map((check) => (
          <li key={check.id} className="flex gap-2 text-sm">
            <span
              className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-sm ${
                check.ok ? "bg-up-soft text-up" : "bg-inset text-muted"
              }`}
            >
              {check.ok ? <Check className="size-3.5" /> : <X className="size-3.5" />}
            </span>
            <span>
              <span className="font-medium">{check.label}. </span>
              <span className="text-muted">{check.detail}</span>
            </span>
          </li>
        ))}
      </ul>
      {row.notes.length > 0 ? (
        <ul className="flex flex-col gap-1 text-sm text-muted">
          {row.notes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      ) : null}
      {row.targetKind && row.takeProfit != null ? (
        <p className="text-sm">
          {row.targetKind === "structure"
            ? "حد سود روی سطح ساختاری بعدی است و از دو برابر ریسک بیشتر است."
            : "حد سود روی حداقل قانون است: دو برابر فاصله ورود تا حد ضرر."}
        </p>
      ) : null}
    </div>
  );
}

function levelsOf(row: Analysis) {
  const levels: { price: number; label: string; tone: "entry" | "stop" | "target" }[] = [];
  if (row.entry != null) levels.push({ price: row.entry, label: "ورود", tone: "entry" });
  if (row.stop != null) levels.push({ price: row.stop, label: "ضرر", tone: "stop" });
  if (row.takeProfit != null) levels.push({ price: row.takeProfit, label: "سود", tone: "target" });
  return levels;
}

async function loadSlice(slice: Ticker[]) {
  try {
    return await loadBatch({ data: { symbols: slice.map((item) => item.symbol) } });
  } catch (cause) {
    const message = cause instanceof Error ? cause.message : "دریافت کندل ناموفق بود";
    return slice.map((item) => ({ symbol: item.symbol, h4: [], h1: [], error: message }));
  }
}

function bySetup(a: Analysis, b: Analysis): number {
  const order: Record<SetupStatus, number> = { ready: 0, watch: 1, trend: 2, none: 3 };
  if (order[a.status] !== order[b.status]) return order[a.status] - order[b.status];
  if (b.score !== a.score) return b.score - a.score;
  return b.quoteVolume - a.quoteVolume;
}

function statusTone(status: SetupStatus): string {
  if (status === "ready") return "bg-up-soft text-up";
  if (status === "watch") return "bg-watch-soft text-watch";
  if (status === "trend") return "bg-blue-soft text-blue";
  return "bg-inset text-muted";
}

function trendName(trend: Trend): string {
  if (trend === "bullish") return "روند صعودی";
  if (trend === "bearish") return "روند نزولی";
  return "بدون روند";
}

function placeLine(row: Analysis): string {
  if (row.error) return "داده ناقص";
  if (!row.activeZone) return row.trend === "range" ? "ناحیه هم‌جهت ندارد" : "ناحیه پله‌ای نیست";
  if (row.atZone || row.distancePercent === 0) return row.side === "short" ? "داخل مقاومت" : "داخل حمایت";
  if (row.distancePercent != null) {
    const target = row.side === "short" ? "تا مقاومت" : "تا حمایت";
    return `${row.distancePercent.toFixed(1)}٪ ${target}`;
  }
  return "بدون ناحیه فعال";
}
