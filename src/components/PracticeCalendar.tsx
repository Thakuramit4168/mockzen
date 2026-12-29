const DAY = 86_400_000, WEEKS = 18;
// Exam dates are Indian dates, wherever the server runs.
const dayOf = (ms: number) => Math.floor((ms + 5.5 * 3_600_000) / DAY);
const SHADE = ["bg-mist", "bg-[#b79bff]", "bg-violet", "bg-ink"];

/** One square for each day, darker with more tests. Columns are weeks, starting on Monday. */
export default function PracticeCalendar({ times, now }: { times: number[]; now: number }) {
  const today = dayOf(now), count = new Map<number, number>();
  for (const t of times) count.set(dayOf(t), (count.get(dayOf(t)) ?? 0) + 1);
  // Day 0 of the epoch was a Thursday, so adding 3 makes Monday the first day of a week.
  const start = today - ((today + 3) % 7) - (WEEKS - 1) * 7;
  let streak = 0;
  for (let d = count.has(today) ? today : today - 1; count.has(d); d--) streak++;
  const active = [...count.keys()].filter((d) => d >= start).length;
  const say = (d: number) => new Date(d * DAY).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });
  return (
    <section className="panel flex flex-col">
      <div className="flex items-baseline justify-between gap-3"><h2 className="t-panel">Practice days</h2><p className="font-bold text-ink">{streak ? `${streak}-day streak` : "No streak yet"}</p></div>
      <div className="my-auto grid grid-flow-col grid-rows-7 gap-1 py-4" style={{ gridTemplateColumns: `repeat(${WEEKS}, minmax(0, 1fr))` }} aria-hidden>
        {Array.from({ length: WEEKS * 7 }, (_, i) => start + i).map((d) => (
          <span key={d} title={d <= today ? `${say(d)}: ${count.get(d) ?? 0} tests` : undefined} className={`aspect-square rounded ${d > today ? "" : SHADE[Math.min(3, count.get(d) ?? 0)]} ${d === today ? "outline-2 outline-offset-1 outline-sun" : ""}`} />
        ))}
      </div>
      <p className="text-sm">{active} {active === 1 ? "day" : "days"} since {say(start)}. Darker means more tests.</p>
    </section>
  );
}
