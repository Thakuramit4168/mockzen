import type { Metadata } from "next";
import Link from "next/link";
import { EXAMS, objective, setsFor, totals } from "@/lib/exams";

export const metadata: Metadata = { title: "Mock tests" };

export default function Mocks() {
  return (
    <div className="wrap py-12 sm:py-16">
      <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">Mock tests</h1>
      <p className="mt-3 max-w-2xl text-lg">A full mock runs every section back to back and is checked against the 2025 cut-off. A section test gives you one section with its own clock.</p>
      <nav aria-label="Jump to exam" className="mt-6 flex flex-wrap gap-2">
        {EXAMS.map((e) => <a key={e.id} href={`#${e.id}`} className="rounded-lg bg-mist px-4 py-2.5 font-semibold text-ink hover:bg-lilac">{e.title}</a>)}
      </nav>
      <div className="mt-10 grid gap-10">
        {EXAMS.map((e) => {
          const t = totals(e.sections);
          return (
            <section key={e.id} id={e.id} className="overflow-hidden rounded-2xl border border-line">
              <div className="flex flex-wrap items-center justify-between gap-5 bg-lilac p-6 sm:p-8">
                <div>
                  <h2 className="text-3xl font-extrabold">{e.title}</h2>
                  <p className="mt-1 font-semibold text-ink">{t.questions} questions, {t.marks} marks, {t.minutes} minutes</p>
                </div>
                <Link href={`/test/${e.id}`} className="key px-6" aria-label={`Start the ${e.title} full mock`}>Start full mock</Link>
              </div>
              <ul className="divide-y divide-line px-6 sm:px-8">
                {objective(e).map((s) => (
                  <li key={s.id} className="grid gap-3 py-5 md:grid-cols-[1.2fr_1fr_auto] md:items-center">
                    <h3 className="text-lg font-bold">{s.name}</h3>
                    <p className="text-sm font-medium tabular-nums">{s.questions} questions, {s.marks} marks, {s.minutes} min</p>
                    <div className="flex flex-wrap gap-2 md:justify-end">
                      {Array.from({ length: setsFor(s.id) }, (_, i) => i + 1).map((n) => (
                        <Link key={n} href={`/test/${e.id}?section=${s.id}&set=${n}`} className="grid min-h-11 min-w-11 place-items-center rounded-lg border-[1.5px] border-lilac px-3 text-sm font-bold text-ink hover:border-violet hover:bg-mist" aria-label={`${e.title}, ${s.name}, set ${n}`}>
                          {setsFor(s.id) > 1 ? `Set ${n}` : "Practise"}
                        </Link>
                      ))}
                    </div>
                  </li>
                ))}
              </ul>
              {e.sections.some((s) => s.id === "descriptive") && <p className="border-t border-line px-6 py-4 text-sm sm:px-8">The full mock ends with a {e.sections.at(-1)!.minutes}-minute descriptive paper for {e.sections.at(-1)!.marks} marks: an email, a situation analysis, and a report or precis.</p>}
            </section>
          );
        })}
      </div>
      <p className="mt-8 max-w-3xl text-sm">English and awareness sections use the same questions as the full mock, so take the full mock first if you want an unseen paper.</p>
    </div>
  );
}
