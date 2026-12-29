"use client";

import Link from "next/link";
import { useState } from "react";
import LocalTime from "./LocalTime";

export interface ClassRow {
  id: string; name: string; email: string; score: number; outOf: number; qualified: boolean; late: boolean; seconds: number; at: number;
}
/** Quotes every cell, and stops a name such as "=SUM(A1)" from running as a formula in Excel. */
const cell = (v: string | number) => `"${(typeof v === "string" && /^[=+\-@\t\r]/.test(v) ? `'${v}` : String(v)).replace(/"/g, '""')}"`;
const minutes = (s: number) => `${Math.max(1, Math.round(s / 60))} min`;

export default function ClassTable({ title, pass, rows }: { title: string; pass: boolean; rows: ClassRow[] }) {
  const [find, setFind] = useState("");
  const shown = rows.map((r) => ({ ...r, rank: rows.findIndex((x) => x.score === r.score) + 1 })).filter((r) => `${r.name} ${r.email}`.toLowerCase().includes(find.toLowerCase()));
  const download = () => {
    const lines = [["Rank", "Name", "Email", "Score", "Out of", ...(pass ? ["Passed"] : []), "Minutes", "Late", "Submitted"], ...shown.map((r) => [r.rank, r.name, r.email, r.score, r.outOf, ...(pass ? [r.qualified ? "Yes" : "No"] : []), Math.round(r.seconds / 60), r.late ? "Yes" : "No", new Date(r.at).toLocaleString("en-IN")])];
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["\uFEFF" + lines.map((l) => l.map(cell).join(",")).join("\r\n")], { type: "text/csv" }));
    a.download = `${title.replace(/[^\w ]+/g, "").trim() || "mock"} results.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };
  return (
    <section className="panel">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="mr-auto text-2xl font-extrabold">Students</h2>
        <input aria-label="Find a student" placeholder="Find a student" className="field max-w-60" value={find} onChange={(e) => setFind(e.target.value)} />
        <button type="button" className="key key-plain" onClick={download}>Download for Excel</button>
      </div>
      <div className="relative mt-4 overflow-x-auto rounded-xl border border-line">
        <table className="w-full min-w-[42rem] text-left tabular-nums">
          <thead className="bg-mist text-sm text-ink"><tr>{["Rank", "Student", "Score", "Time taken", "Submitted", ""].map((h) => <th key={h} className="p-3.5">{h || <span className="sr-only">Paper</span>}</th>)}</tr></thead>
          <tbody>
            {shown.map((r) => (
              <tr key={r.id} className="border-t border-line">
                <td className="p-3.5 font-extrabold text-ink">{r.rank}</td>
                <td className="p-3.5"><span className="block font-bold text-ink">{r.name}</span><span className="text-sm">{r.email}</span></td>
                <td className="p-3.5 whitespace-nowrap"><span className="font-bold text-ink">{r.score} / {r.outOf}</span>{pass && <span className={`ml-2 text-sm font-bold ${r.qualified ? "text-ok" : "text-no"}`}>{r.qualified ? "Pass" : "Fail"}</span>}</td>
                <td className="p-3.5 whitespace-nowrap">{minutes(r.seconds)}{r.late && <span className="ml-2 text-sm font-bold text-no">Late</span>}</td>
                <td className="p-3.5 text-sm"><LocalTime iso={r.at} /></td>
                <td className="p-3.5"><Link href={`/results/${r.id}`} className="font-semibold text-violet hover:underline" aria-label={`Open ${r.name}'s paper`}>Open paper</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
        {!shown.length && <p className="p-5">No student matches that search.</p>}
      </div>
    </section>
  );
}
