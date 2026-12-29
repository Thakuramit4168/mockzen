import type { Metadata } from "next";
import Link from "next/link";
import Band from "@/components/Band";
import JoinCode from "@/components/JoinCode";
import { query } from "@/lib/db";
import { getUser } from "@/lib/auth";
import { EXAMS, objective, setsFor, totals } from "@/lib/exams";

export const metadata: Metadata = { title: "Mock tests" };

interface Listed {
  code: string; title: string; description: string; teacher: string; questions: number; minutes: number;
}
/** Open teacher mocks that their teachers chose to list. Without a database the page still shows Mockzen's papers. */
const listed = () =>
  query<Listed>(
    `select m.code, m.title, m.draft->>'description' as description, u.name as teacher, x.questions, x.minutes
     from mocks m join users u on u.id = m.teacher_id,
       lateral (select sum(jsonb_array_length(s->'questions'))::int as questions, sum((s->>'minutes')::int)::int as minutes from jsonb_array_elements(m.draft->'sections') s) x
     where m.listed and m.published and (m.opens_at is null or m.opens_at <= now()) and (m.closes_at is null or m.closes_at > now())
     order by m.updated_at desc limit 60`,
  ).catch((e) => {
    console.error("Teacher mocks could not be loaded", e);
    return [];
  });

export default async function Mocks() {
  const user = await getUser(), shared = await listed();
  return (
    <>
      <Band title="Mock tests" shape={{ kind: "palette" }} label="A question palette filling in as questions are answered.">
        <p className="mb-5 max-w-2xl leading-relaxed text-white/90">A full mock runs every section back to back and is checked against the 2025 cut-off. A section test gives you one section with its own clock.</p>
        <JoinCode />
      </Band>
      <div className="wrap py-6">
      {shared.length > 0 && (
        <section className="mb-8">
          <h2 className="t-panel">From teachers</h2>
          <ul className="mt-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {shared.map((m) => (
              <li key={m.code} className="flex flex-col panel">
                <h3 className="text-xl font-bold">{m.title}</h3>
                <p className="mt-1 text-sm font-semibold">By {m.teacher}</p>
                {m.description && <p className="mt-3 line-clamp-3 leading-relaxed">{m.description}</p>}
                <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-5">
                  <p className="text-sm font-semibold text-ink tabular-nums">{m.questions} questions, {m.minutes} min</p>
                  <Link href={`/mock/${m.code}`} className="key px-4 text-sm" aria-label={`Open ${m.title}`}>Open</Link>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
      <h2 className="t-panel">SBI papers by Mockzen</h2>
      <div className="mt-5 grid items-start gap-5 xl:grid-cols-2">
        {EXAMS.map((e) => {
          const t = totals(e.sections);
          return (
            <section key={e.id} id={e.id} className="overflow-hidden rounded-2xl border border-line bg-white">
              <div className={`ground flex flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-6 bg-ink text-white`}>
                <div>
                  <h3 className="t-panel font-extrabold">{e.title}</h3>
                  <p className="mt-1 font-semibold">{t.questions} questions, {t.marks} marks, {t.minutes} minutes</p>
                </div>
                <Link href={`/test/${e.id}`} className="key key-sun" aria-label={`Start the ${e.title} full mock`}>Start full mock</Link>
              </div>
              <ul className="divide-y divide-line px-5 sm:px-6">
                {objective(e).map((s) => (
                  <li key={s.id} className="grid gap-2.5 py-3 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
                    <div><h4 className="font-bold">{s.name}</h4>
                    <p className="mt-0.5 text-sm font-medium tabular-nums">{s.questions} questions, {s.marks} marks, {s.minutes} min</p></div>
                    <div className="flex flex-wrap gap-2 md:justify-end">
                      {Array.from({ length: setsFor(s.id) }, (_, i) => i + 1).map((n) => (
                        <Link key={n} href={`/test/${e.id}?section=${s.id}&set=${n}`} className="grid min-h-10 min-w-10 place-items-center rounded-xl bg-mist px-3 text-sm font-bold text-ink shadow-[0_3px_0_var(--color-lilac)] transition-transform hover:-translate-y-0.5 hover:bg-violet hover:text-white" aria-label={`${e.title}, ${s.name}, set ${n}`}>
                          {setsFor(s.id) > 1 ? `Set ${n}` : "Practise"}
                        </Link>
                      ))}
                    </div>
                  </li>
                ))}
              </ul>
              {e.sections.some((s) => s.id === "descriptive") && <p className="border-t border-line px-5 py-3 text-sm sm:px-6">The full mock ends with a {e.sections.at(-1)!.minutes}-minute descriptive paper for {e.sections.at(-1)!.marks} marks: an email, a situation analysis, and a report or precis.</p>}
            </section>
          );
        })}
      </div>
      <p className="mt-8 max-w-3xl text-sm">English and awareness sections use the same questions as the full mock, so take the full mock first if you want an unseen paper.{!user && " You need a free account to start a test, so that your results are saved."}</p>
      </div>
    </>
  );
}
