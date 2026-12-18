import type { Candle, TrendLine, Zone } from "@/lib/strategy";
import { formatPrice } from "@/lib/format";

type Level = { price: number; label: string; tone: "entry" | "stop" | "target" };

const TONE = {
  entry: "var(--color-blue)",
  stop: "var(--color-down)",
  target: "var(--color-up)",
} as const;

export function CandleChart({
  candles,
  zones,
  active,
  trendline,
  levels,
  markTime,
  compact = false,
  label,
}: {
  candles: Candle[];
  zones: Zone[];
  active: Zone | null;
  trendline: TrendLine | null;
  levels: Level[];
  markTime?: number | null;
  compact?: boolean;
  label: string;
}) {
  const view = candles.slice(compact ? -64 : -96);
  if (view.length < 2) {
    return <p className="px-3 py-6 text-sm text-muted">کندل کافی برای نمودار نیست.</p>;
  }

  const width = 640;
  const height = compact ? 168 : 292;
  const padL = 10;
  const padR = 68;
  const padT = 12;
  const padB = 24;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const t0 = view[0].time;
  const t1 = view[view.length - 1].time;

  let min = Infinity;
  let max = -Infinity;
  for (const candle of view) {
    min = Math.min(min, candle.low);
    max = Math.max(max, candle.high);
  }
  const mid = (min + max) / 2 || 1;
  if (active && active.low > mid * 0.8 && active.high < mid * 1.2) {
    min = Math.min(min, active.low);
    max = Math.max(max, active.high);
  }
  for (const level of levels) {
    if (level.price > mid * 0.86 && level.price < mid * 1.16) {
      min = Math.min(min, level.price);
      max = Math.max(max, level.price);
    }
  }
  const span = max - min || mid * 0.02;
  min -= span * 0.08;
  max += span * 0.1;

  const xAt = (time: number) => padL + ((time - t0) / (t1 - t0 || 1)) * plotW;
  const yAt = (price: number) => padT + ((max - price) / (max - min)) * plotH;
  const slot = plotW / view.length;
  const ticks = [0, 1, 2, 3].map((i) => max - ((max - min) * i) / 3);
  const times = [view[0], view[Math.floor(view.length / 2)], view[view.length - 1]];

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="h-auto w-full overflow-hidden"
      style={{ direction: "ltr" }}
      role="img"
      aria-label={label}
    >
      {ticks.map((tick) => (
        <g key={tick}>
          <line
            x1={padL}
            x2={padL + plotW}
            y1={yAt(tick)}
            y2={yAt(tick)}
            stroke="var(--color-line)"
          />
          <text
            x={width - 6}
            y={yAt(tick) + 4}
            textAnchor="end"
            fill="var(--color-muted)"
            fontSize="11"
            fontFamily="var(--font-mono)"
          >
            {formatPrice(tick)}
          </text>
        </g>
      ))}
      {zones.map((zone) => {
        const x1 = Math.max(padL, Math.min(padL + plotW, xAt(zone.timeStart)));
        const rawX2 = zone.id === active?.id ? padL + plotW : xAt(zone.timeEnd);
        const x2 = Math.max(x1 + 8, Math.min(padL + plotW, rawX2));
        const y = yAt(zone.high);
        const boxH = Math.max(2, yAt(zone.low) - y);
        const on = zone.id === active?.id;
        return (
          <g key={`${zone.kind}-${zone.id}-${zone.timeStart}`}>
            <rect
              x={x1}
              y={y}
              width={x2 - x1}
              height={boxH}
              fill="var(--color-blue)"
              fillOpacity={on ? 0.16 : 0.07}
              stroke="var(--color-blue)"
              strokeOpacity={on ? 0.95 : 0.4}
            />
            {on ? (
              <line
                x1={x1}
                x2={x2}
                y1={y + boxH / 2}
                y2={y + boxH / 2}
                stroke="var(--color-blue)"
                strokeDasharray="4 3"
                strokeOpacity={0.85}
              />
            ) : null}
          </g>
        );
      })}
      {view.map((candle, index) => {
        const x = padL + slot * index + slot / 2;
        const up = candle.close >= candle.open;
        const bodyTop = Math.min(yAt(candle.open), yAt(candle.close));
        const bodyH = Math.max(1, Math.abs(yAt(candle.close) - yAt(candle.open)));
        const marked = markTime === candle.time;
        return (
          <g key={candle.time}>
            <line
              x1={x}
              x2={x}
              y1={yAt(candle.high)}
              y2={yAt(candle.low)}
              stroke="var(--color-candle)"
              strokeWidth="1"
            />
            <rect
              x={x - Math.max(1.1, slot * 0.3)}
              y={bodyTop}
              width={Math.max(2.2, slot * 0.6)}
              height={bodyH}
              fill={up ? "var(--color-candle)" : "var(--color-surface)"}
              stroke={marked ? "var(--color-blue)" : "var(--color-candle)"}
              strokeWidth={marked ? 1.6 : 1}
            />
          </g>
        );
      })}
      {trendline ? (
        <line
          x1={padL}
          y1={yAt(trendline.m * t0 + trendline.b)}
          x2={padL + plotW}
          y2={yAt(trendline.m * t1 + trendline.b)}
          stroke="var(--color-ink)"
          strokeWidth="1.6"
        />
      ) : null}
      {levels.map((level) => (
        <g key={level.tone}>
          <line
            x1={padL}
            x2={padL + plotW}
            y1={yAt(level.price)}
            y2={yAt(level.price)}
            stroke={TONE[level.tone]}
            strokeDasharray={level.tone === "entry" ? "0" : "5 4"}
            strokeWidth="1.25"
          />
        </g>
      ))}
      {times.map((candle) => (
        <text
          key={candle.time}
          x={xAt(candle.time)}
          y={height - 6}
          textAnchor="middle"
          fill="var(--color-muted)"
          fontSize="11"
          fontFamily="var(--font-sans)"
        >
          {new Intl.DateTimeFormat("fa-IR", { month: "short", day: "numeric" }).format(candle.time)}
        </text>
      ))}
    </svg>
  );
}
