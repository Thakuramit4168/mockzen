import Link from "next/link";
import type { AttemptSummary } from "@/lib/types";
import LocalTime from "./LocalTime";

export default function ResultsList({ list }: { list: AttemptSummary[] }) {
  return (
    <ul className="divide-y divide-line">
      {list.map((a) => (
        <li key={a.id}>
          <Link href={`/results/${a.id}`} className="grid gap-x-8 gap-y-1 rounded-lg px-2 py-3 hover:bg-mist sm:grid-cols-[1fr_auto_9rem] sm:items-center">
            <span className="min-w-0">
              <span className="block font-bold text-ink">{a.title}</span>
              <span className="text-sm"><LocalTime iso={a.submittedAt} /></span>
            </span>
            <span className="text-xl font-extrabold text-ink tabular-nums">{a.score} <span className="text-sm font-semibold text-body">/ {a.outOf}</span></span>
            <span className={`text-sm font-bold sm:text-right ${a.cutoff ? (a.qualified ? "text-ok" : "text-no") : ""}`}>
              {a.cutoff ? `${a.qualified ? "Cleared" : "Below"} ${a.examId ? "cut-off" : "pass mark"}` : a.sectionId ? "Section test" : "Teacher's mock"}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
