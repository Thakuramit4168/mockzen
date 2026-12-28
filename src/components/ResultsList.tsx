"use client";

import Link from "next/link";
import { useAttempts } from "@/lib/store";

export default function ResultsList() {
  const list = useAttempts();
  if (list === undefined) return <p className="mt-10" role="status">Loading your results</p>;
  if (!list?.length)
    return (
      <div className="mt-10 rounded-2xl bg-mist p-8">
        <h2 className="text-2xl font-extrabold">No attempts yet</h2>
        <p className="mt-2 max-w-lg">Finish a mock and your score, cut-off check and solutions will appear here. A 20-minute section test is a good first step.</p>
        <Link href="/mocks" className="key mt-6">Choose a mock</Link>
      </div>
    );
  return (
    <ul className="mt-10 divide-y divide-line overflow-hidden rounded-2xl border border-line">
      {list.map(({ id, title, submittedAt, result: r }) => (
        <li key={id}>
          <Link href={`/results/${id}`} className="grid gap-x-6 gap-y-1 p-5 hover:bg-mist sm:grid-cols-[1fr_auto_10rem] sm:items-center">
            <span>
              <span className="block text-lg font-bold text-ink">{title}</span>
              <span className="text-sm">{new Date(submittedAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</span>
            </span>
            <span className="text-xl font-extrabold text-ink tabular-nums">{r.score} <span className="text-sm font-semibold text-body">/ {r.outOf}</span></span>
            <span className={`text-sm font-bold sm:text-right ${r.cutoff ? (r.qualified ? "text-ok" : "text-no") : ""}`}>{r.cutoff ? (r.qualified ? "Cleared cut-off" : "Below cut-off") : "Section test"}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
