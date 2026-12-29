import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import Band from "@/components/Band";
import JoinCode from "@/components/JoinCode";
import LocalTime from "@/components/LocalTime";
import PracticeCalendar from "@/components/PracticeCalendar";
import ScoreTrend from "@/components/ScoreTrend";
import Skeleton from "@/components/Skeleton";
import { listAttempts } from "@/lib/attempts";
import { requireUser } from "@/lib/auth";
import { query } from "@/lib/db";
import type { User } from "@/lib/types";
import { cutoffFor, DEFAULT_STATE, EXAMS, objective, totals } from "@/lib/exams";

export const metadata: Metadata = { title: "Dashboard" };

const SUBJECT: Record<string, string> = { english: "English", quant: "Quant", reasoning: "Reasoning", awareness: "Awareness" };

export default async function Page() {
  const user = await requireUser("/dashboard");
  return <Suspense fallback={<Skeleton />}><Dashboard user={user} /></Suspense>;
}

async function Dashboard({ user }: { user: User }) {
  const [list, running, strength, [{ now }]] = await Promise.all([
    listAttempts(user.id),
    query<{ code: string; title: string }>("select m.code, a.title from attempts a join mocks m on m.id = a.mock_id where a.user_id = $1 and a.submitted_at is null order by a.started_at desc limit 3", [user.id]),
    query<{ subject: string; right: number; wrong: number; total: number }>(
      `select case when a.exam_id is null then s->>'name' else s->>'id' end as subject, sum((s->>'correct')::int)::int as right, sum((s->>'wrong')::int)::int as wrong, sum((s->>'total')::int)::int as total
       from attempts a, jsonb_array_elements(a.sections) s where a.user_id = $1 and a.submitted_at is not null group by 1 order by 4 desc limit 12`,
      [user.id],
    ),
    query<{ now: Date }>("select now() as now"),
  ]);
  // A teacher's "Quant" section counts with Mockzen's own.
  const merged = new Map<string, { name: string; right: number; wrong: number; total: number }>();
  for (const s of strength) {
    const name = SUBJECT[s.subject] ?? s.subject, m = merged.get(name.toLowerCase()) ?? { name, right: 0, wrong: 0, total: 0 };
    merged.set(name.toLowerCase(), { name: m.name, right: m.right + s.right, wrong: m.wrong + s.wrong, total: m.total + s.total });
  }
  const sections = [...merged.values()].filter((s) => s.total).map((s) => ({ ...s, pct: Math.round((s.right / s.total) * 100) })).sort((a, b) => a.pct - b.pct);
  const checked = list.filter((a) => a.cutoff), cleared = checked.filter((a) => a.qualified).length;
  const average = list.length ? Math.round(list.reduce((t, a) => t + (Math.max(0, a.score) / a.outOf) * 100, 0) / list.length) : 0;
  const interview = list.find((a) => a.qualified && a.examId), last = list[0], lastPct = last ? Math.max(0, (last.score / last.outOf) * 100) : 0;
  const lanes = EXAMS.map((e) => {
    const tries = list.filter((a) => a.examId === e.id && !a.sectionId), best = tries.toSorted((x, y) => y.score - x.score)[0];
    const outOf = best?.outOf ?? objective(e).reduce((t, s) => t + s.marks, 0), cut = best?.cutoff?.value ?? cutoffFor(e, "GEN", DEFAULT_STATE).value;
    return { e, best, tries: tries.length, pct: best ? Math.max(0, (best.score / outOf) * 100) : 0, cut, cutPct: (cut / outOf) * 100 };
  });
  return (
    <>
      <Band
        title={`Hello, ${user.name.split(" ")[0]}`}
        shape={last ? { kind: "wall", score: lastPct, lost: 0, cut: last.cutoff && (last.cutoff.value / last.outOf) * 100 } : { kind: "palette" }}
        label={last ? `Your last paper as a hundred keys: ${Math.round(lastPct)} are lit.` : "A question palette filling in."}
        caption={last && `Your last paper: ${Math.round(lastPct)}%`}
        facts={[["Mocks taken", list.length], ["Average score", `${average}%`], ["Cut-offs cleared", `${cleared} of ${checked.length}`]]}
      >
        <JoinCode />
      </Band>

      <div className="wrap grid grid-cols-[minmax(0,1fr)] gap-5 py-6 lg:grid-cols-12">
        {running.map((r) => (
          <div key={r.code} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-sun px-5 py-3 text-ink lg:col-span-12"><p className="font-bold">{r.title} is still running</p><Link href={`/mock/${r.code}`} className="key">Resume test</Link></div>
        ))}

        <section className="panel lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div><h2 className="t-panel">{interview ? "Your interview is open" : "The road to your interview"}</h2><p className="text-sm">{interview ? `You cleared ${interview.title.split(":")[0]}. The panel is ready for you.` : "Reach the cut-off in any full mock and the AI panel calls you in."}</p></div>
            {interview && <Link href="/interview" className="key">Enter the interview room</Link>}
          </div>
          <ul className="mt-3 divide-y divide-line">
            {lanes.map(({ e, best, tries, pct, cut, cutPct }) => {
              const t = totals(e.sections);
              return (
                <li key={e.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-5 gap-y-2 py-3 sm:grid-cols-[11rem_minmax(0,1fr)_6.5rem]">
                  <div><h3 className="font-bold">{e.title}</h3><p className="text-sm tabular-nums">{best ? `Best ${best.score}, ${tries} ${tries === 1 ? "try" : "tries"}` : `${t.questions} questions, ${t.minutes} min`}</p></div>
                  <div className="max-sm:order-3 max-sm:col-span-2">
                    <div className="relative h-3 rounded-full bg-mist">
                      <div className={`h-full rounded-full ${best?.qualified ? "bg-[#1fb36c]" : "bg-violet"}`} style={{ width: `${pct}%` }} />
                      <span className="absolute -inset-y-1 w-1 -translate-x-1/2 rounded bg-ink ring-2 ring-white" style={{ left: `${cutPct}%` }} />
                    </div>
                    <p className="relative mt-1 h-5 text-sm font-semibold text-ink tabular-nums"><span className="absolute -translate-x-1/2 whitespace-nowrap" style={{ left: `${cutPct}%` }}>Cut-off {cut}</span></p>
                  </div>
                  <Link href={`/test/${e.id}`} className="key key-plain px-3 text-sm" aria-label={`Start ${e.title}`}>{best ? "Try again" : "Start"}</Link>
                </li>
              );
            })}
          </ul>
        </section>
        <div className="grid lg:col-span-4"><PracticeCalendar times={list.map((a) => a.submittedAt)} now={now.getTime()} /></div>

        <section className="panel flex flex-col lg:col-span-5">
          <h2 className="t-panel">{list.length > 1 ? `Your last ${Math.min(12, list.length)} scores` : "Your scores"}</h2>
          {list.length ? <ScoreTrend list={list.slice(0, 12).reverse()} /> : (
            <div className="my-auto py-6"><p className="leading-relaxed">Every test you finish adds a bar here, with a line for the mark you needed.</p><Link href="/mocks" className="key mt-4">Take a 20-minute section test</Link></div>
          )}
        </section>
        <section className="panel lg:col-span-3">
          <h2 className="t-panel">Section strength</h2>
          {sections.length ? (
            <ul className="mt-4 grid gap-4">
              {sections.slice(0, 5).map((s) => (
                <li key={s.name}>
                  <p className="flex items-baseline justify-between gap-3 text-ink"><span className="min-w-0 truncate font-semibold">{s.name}</span><span className="font-extrabold tabular-nums">{s.pct}%</span></p>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-mist" aria-hidden><div className="h-full rounded-full bg-violet" style={{ width: `${s.pct}%` }} /></div>
                  <p className="mt-1 text-sm tabular-nums">{s.right} right, {s.wrong} wrong, {s.total - s.right - s.wrong} skipped</p>
                </li>
              ))}
            </ul>
          ) : <p className="mt-3 leading-relaxed">Your weakest section shows first once you finish a test.</p>}
        </section>
        <section className="panel lg:col-span-4">
          <div className="flex items-center justify-between gap-4"><h2 className="t-panel">Latest results</h2>{list.length > 5 && <Link href="/results" className="py-1 font-bold text-violet hover:underline">See all {list.length}</Link>}</div>
          {list.length ? (
            <ul className="mt-2 divide-y divide-line">
              {list.slice(0, 5).map((a) => (
                <li key={a.id}><Link href={`/results/${a.id}`} className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-2.5 hover:bg-mist">
                  <span className="min-w-0 flex-1"><span className="block truncate font-bold text-ink">{a.title}</span><span className="text-sm"><LocalTime iso={a.submittedAt} /></span></span>
                  <span className="text-right"><span className="block font-extrabold text-ink tabular-nums">{a.score} <span className="text-sm font-medium text-body">/ {a.outOf}</span></span>{a.cutoff && <span className={`text-sm font-bold ${a.qualified ? "text-ok" : "text-no"}`}>{a.qualified ? "Cleared" : "Below"}</span>}</span>
                </Link></li>
              ))}
            </ul>
          ) : <p className="mt-3 leading-relaxed">Finished tests appear here with their solutions.</p>}
        </section>
      </div>
    </>
  );
}
