import Link from "next/link";
import type { AttemptSummary } from "@/lib/types";

/** Recent scores as a share of the maximum, oldest first. A line marks the cut-off where there is one. */
export default function ScoreTrend({ list }: { list: AttemptSummary[] }) {
  return (
    <figure className="flex flex-1 flex-col">
      <ol className="mt-4 flex min-h-48 flex-1 items-end gap-2 border-b-2 border-line sm:gap-2.5">
        {list.map((a) => {
          const pct = Math.max(0, (a.score / a.outOf) * 100), cut = a.cutoff && (a.cutoff.value / a.outOf) * 100, ok = !!a.cutoff && a.qualified;
          return (
            <li key={a.id} className="relative h-full min-h-48 max-w-16 flex-1">
              <Link href={`/results/${a.id}`} className="group absolute inset-0 rounded-xl" title={`${a.title}: ${a.score} of ${a.outOf}${a.cutoff ? `, needed ${a.cutoff.value}` : ""}`}>
                <span className="absolute inset-x-0 text-center text-sm font-extrabold text-ink tabular-nums" style={{ bottom: `calc(${Math.max(pct, cut ?? 0) * 0.84}% + 0.35rem)` }}>{Math.round(pct)}%</span>
                <span className={`absolute inset-x-0 bottom-0 rounded-t-lg transition-opacity group-hover:opacity-80 ${ok ? "bg-[#1fb36c]" : "bg-violet"}`} style={{ height: `max(4px, ${pct * 0.84}%)` }} />
                {cut !== null && <span className="absolute -inset-x-0.5 h-1 rounded bg-ink ring-2 ring-white" style={{ bottom: `${cut * 0.84}%` }} />}
                <span className="sr-only">{a.title}</span>
              </Link>
            </li>
          );
        })}
      </ol>
      <figcaption className="mt-3 text-sm">Oldest first. The dark line is the mark you needed; green bars reached it.</figcaption>
    </figure>
  );
}
