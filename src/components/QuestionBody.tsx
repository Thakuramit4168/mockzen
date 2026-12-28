import type { ChartData, Passage } from "@/lib/types";

const SERIES = ["#6e24f0", "#e08a00"];
const INK = "#24164f";

/** Directions, passage, points, table or chart shared by a group of questions. */
export function PassageView({ p }: { p: Passage }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4 leading-relaxed text-ink">
      <p className="text-sm font-semibold text-body">{p.directions}</p>
      {p.text && <p className="whitespace-pre-line">{p.text}</p>}
      {p.points && (
        <ul className="grid gap-2">
          {p.points.map((x) => <li key={x} className="border-b border-line pb-2 last:border-0">{x}</li>)}
        </ul>
      )}
      {p.table && (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm tabular-nums">
            <thead>
              <tr>{p.table.head.map((h, i) => <th key={i} className="border border-line bg-mist p-2.5 text-left">{h}</th>)}</tr>
            </thead>
            <tbody>
              {p.table.rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} className="border border-line p-2.5">{c}</td>)}</tr>)}
            </tbody>
          </table>
        </div>
      )}
      {p.chart && (p.chart.kind === "pie" ? <Pie c={p.chart} /> : <Plot c={p.chart} />)}
    </div>
  );
}

function Pie({ c }: { c: Extract<ChartData, { kind: "pie" }> }) {
  const ends = c.slices.map((_, i) => c.slices.slice(0, i + 1).reduce((a, s) => a + s.percent, 0));
  // Rounded so that server and browser print the same path.
  const at = (pct: number, r: number) => {
    const a = (pct / 100) * 2 * Math.PI;
    return [+(160 + r * Math.sin(a)).toFixed(2), +(130 - r * Math.cos(a)).toFixed(2)];
  };
  return (
    <svg viewBox="0 0 320 260" className="mx-auto w-full max-w-sm" role="img" aria-label={`Pie chart. ${c.slices.map((s) => `${s.label} ${s.percent}%`).join(", ")}. ${c.note}.`}>
      {c.slices.map((s, i) => {
        const from = ends[i] - s.percent, mid = from + s.percent / 2, light = i % 2 === 1;
        const [x1, y1] = at(from, 84), [x2, y2] = at(ends[i], 84), [lx, ly] = at(mid, 58), [tx, ty] = at(mid, 98);
        return (
          <g key={s.label}>
            <path d={`M160 130 L${x1} ${y1} A84 84 0 ${s.percent > 50 ? 1 : 0} 1 ${x2} ${y2} Z`} fill={light ? "#c9b5ef" : "#6e24f0"} stroke="#fff" strokeWidth="2.5" />
            <text x={lx} y={ly + 4} textAnchor="middle" fontSize="12.5" fontWeight="700" fill={light ? INK : "#fff"}>{s.percent}%</text>
            <text x={tx} y={ty + 4} textAnchor={Math.abs(tx - 160) < 14 ? "middle" : tx > 160 ? "start" : "end"} fontSize="12" fontWeight="600" fill={INK}>{s.label}</text>
          </g>
        );
      })}
    </svg>
  );
}

/** Bar or line chart. Every value is printed because candidates must read it exactly. */
function Plot({ c }: { c: Exclude<ChartData, { kind: "pie" }> }) {
  const max = Math.max(...c.series.flatMap((s) => s.values));
  const tick = [10, 20, 25, 50, 100, 150, 200, 250, 500, 1000, 2000, 5000].find((t) => t * 4 >= max * 1.05) ?? Math.ceil(max / 4);
  // Narrow enough that a phone shows all of it without scrolling.
  const x0 = 32, w = 346, h = 200, step = w / c.labels.length;
  const y = (v: number) => +(24 + h - (v / (tick * 4)) * h).toFixed(1);
  const x = (i: number) => +(x0 + step * (i + 0.5)).toFixed(1);
  // Weekday names do not fit side by side.
  const short = c.labels.some((l) => l.length > 8);
  const tip = (s: number, i: number) => `${c.series[s].name}, ${c.labels[i]}: ${c.series[s].values[i]}`;
  return (
    <figure>
      <figcaption className="mb-2 flex gap-5 text-sm font-semibold">
        {c.series.map((s, i) => (
          <span key={s.name} className="flex items-center gap-2"><span className="size-3 rounded-sm" style={{ background: SERIES[i] }} />{s.name}</span>
        ))}
      </figcaption>
      <div>
        <svg viewBox="0 0 380 254" className="w-full max-w-xl" role="img" aria-label={`${c.kind} chart of ${c.unit}. ${c.labels.map((l, i) => `${l}: ${c.series.map((s) => `${s.name} ${s.values[i]}`).join(", ")}`).join("; ")}.`}>
          {[0, 1, 2, 3, 4].map((k) => (
            <g key={k}>
              <line x1={x0} x2={x0 + w} y1={y(k * tick)} y2={y(k * tick)} stroke="#e3daf5" />
              <text x={x0 - 7} y={y(k * tick) + 4} textAnchor="end" fontSize="11" fill="#51467a">{k * tick}</text>
            </g>
          ))}
          {c.labels.map((l, i) => <text key={l} x={x(i)} y={245} textAnchor="middle" fontSize="11.5" fontWeight="600" fill={INK}>{short ? l.slice(0, 3) : l}</text>)}
          {c.kind === "line" && c.series.map((s, k) => <polyline key={s.name} points={s.values.map((v, i) => `${x(i)},${y(v)}`).join(" ")} fill="none" stroke={SERIES[k]} strokeWidth="2.5" />)}
          {c.series.map((s, k) =>
            s.values.map((v, i) => {
              if (c.kind === "bar") {
                const bx = +(x(i) + (k ? 1 : -27)).toFixed(1);
                return (
                  <g key={`${k}${i}`}>
                    <path d={`M${bx} ${y(0)} V${y(v) + 4} q0 -4 4 -4 h18 q4 0 4 4 V${y(0)} Z`} fill={SERIES[k]}><title>{tip(k, i)}</title></path>
                    <text x={bx + 13} y={y(v) - 5} textAnchor="middle" fontSize="11.5" fontWeight="700" fill={INK}>{v}</text>
                  </g>
                );
              }
              const other = c.series[1 - k].values[i], above = v > other || (v === other && k === 0);
              return (
                <g key={`${k}${i}`}>
                  <circle cx={x(i)} cy={y(v)} r="5" fill={SERIES[k]} stroke="#fff" strokeWidth="2"><title>{tip(k, i)}</title></circle>
                  <text x={x(i)} y={y(v) + (above ? -10 : 19)} textAnchor="middle" fontSize="11.5" fontWeight="700" fill={INK} stroke="#fff" strokeWidth="3" paintOrder="stroke">{v}</text>
                </g>
              );
            }),
          )}
        </svg>
      </div>
    </figure>
  );
}
