import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import Band from "@/components/Band";
import LocalTime from "@/components/LocalTime";
import { CopyLink, MockMenu, NewMock } from "@/components/MockActions";
import Skeleton from "@/components/Skeleton";
import { requireUser } from "@/lib/auth";
import { query } from "@/lib/db";
import type { User } from "@/lib/types";

export const metadata: Metadata = { title: "My mocks" };

interface Row {
  id: string; title: string; code: string; published: boolean; closed: boolean; upcoming: boolean; questions: number; minutes: number; students: number; average: number | null;
}
const DAYS = 14;
const WAYS = [
  ["Type", "Write questions one by one, with passages and solutions."],
  ["Paste", "Copy rows from Excel or Google Sheets, or upload a CSV file."],
  ["Generate", "Add fresh quant and reasoning sets with worked solutions."],
];
const STATE = { Live: "bg-ok-soft text-ok", Scheduled: "bg-sun/30 text-ink", Draft: "bg-mist text-ink", Closed: "bg-no-soft text-no" };
const stateOf = (m: Row): keyof typeof STATE => (!m.published ? "Draft" : m.closed ? "Closed" : m.upcoming ? "Scheduled" : "Live");

export default async function Page() {
  const user = await requireUser("/teach", "teacher");
  return <Suspense fallback={<Skeleton />}><Dashboard user={user} /></Suspense>;
}

async function Dashboard({ user }: { user: User }) {
  const [mocks, days, latest] = await Promise.all([
    query<Row>(
      `select m.id, m.title, m.code, m.published, coalesce(m.closes_at < now(), false) as closed, coalesce(m.opens_at > now(), false) as upcoming, x.questions, x.minutes, y.students, y.average
       from mocks m,
         lateral (select coalesce(sum(jsonb_array_length(s->'questions')), 0)::int as questions, sum((s->>'minutes')::int)::int as minutes from jsonb_array_elements(m.draft->'sections') s) x,
         lateral (select count(distinct a.user_id)::int as students, round(avg(greatest(a.score, 0) / nullif(a.out_of, 0) * 100))::int as average from attempts a where a.mock_id = m.id and a.submitted_at is not null and a.user_id <> m.teacher_id) y
       where m.teacher_id = $1 order by m.updated_at desc`,
      [user.id],
    ),
    query<{ day: string; papers: number }>(
      `select to_char(d, 'DD Mon') as day, count(a.id)::int as papers
       from generate_series((now() at time zone 'Asia/Kolkata')::date - ${DAYS - 1}, (now() at time zone 'Asia/Kolkata')::date, interval '1 day') d
       left join (select a.id, a.submitted_at from attempts a join mocks m on m.id = a.mock_id where m.teacher_id = $1 and a.user_id <> $1 and a.submitted_at is not null) a on (a.submitted_at at time zone 'Asia/Kolkata')::date = d::date
       group by d order by d`,
      [user.id],
    ),
    query<{ id: string; name: string; title: string; score: number; out_of: number; at: Date }>(
      `select a.id, u.name, m.title, a.score, a.out_of, a.submitted_at as at from attempts a join mocks m on m.id = a.mock_id join users u on u.id = a.user_id
       where m.teacher_id = $1 and a.user_id <> $1 and a.submitted_at is not null order by a.submitted_at desc limit 6`,
      [user.id],
    ),
  ]);
  const recent = days.reduce((t, d) => t + d.papers, 0), most = Math.max(1, ...days.map((d) => d.papers));
  return (
    <>
      <Band
        title={mocks.length ? "My mocks" : `Welcome, ${user.name.split(" ")[0]}`}
        shape={mocks.length ? { kind: "code", text: mocks[0].code } : { kind: "stacks", parts: [3, 5, 4], onViolet: true }}
        label={mocks.length ? `The code of your latest mock, ${mocks[0].code}, built from keys.` : "Three stacks of question keys."}
        facts={mocks.length ? [["Mocks", mocks.length], ["Live now", mocks.filter((m) => stateOf(m) === "Live").length], ["Students reached", mocks.reduce((a, m) => a + m.students, 0)]] : undefined}
      >
        {!mocks.length && <p className="mb-4 max-w-xl leading-relaxed">Build a mock here, share its six-character code with your class, and see every score as papers come in.</p>}
        <NewMock className="key key-sun" label={mocks.length ? "Create a mock" : "Create your first mock"} />
      </Band>

      <div className="wrap grid grid-cols-[minmax(0,1fr)] gap-5 py-6 lg:grid-cols-12">
        {!mocks.length ? WAYS.map(([h, t]) => <section key={h} className="panel lg:col-span-4"><h2 className="t-panel">{h}</h2><p className="mt-1.5 leading-relaxed">{t}</p></section>) : (
          <>
            <section className="lg:col-span-8">
              <h2 className="sr-only">Every mock</h2>
              <ul className="grid grid-cols-[minmax(0,1fr)] gap-4">
                {mocks.map((m) => {
                  const label = stateOf(m), title = m.title || "Untitled mock";
                  return (
                    <li key={m.id} className="panel grid grid-cols-[minmax(0,1fr)] gap-x-6 gap-y-3 md:grid-cols-[minmax(0,1fr)_auto_auto] md:items-center">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2.5"><h3 className="t-panel min-w-0 truncate font-extrabold"><Link href={`/teach/mocks/${m.id}`} className="hover:underline">{title}</Link></h3><span className={`shrink-0 rounded-md px-2 text-sm font-bold ${STATE[label]}`}>{label}</span></div>
                        <p className="text-sm tabular-nums">{m.questions} questions, {m.minutes} min</p>
                      </div>
                      <p className="flex gap-1" aria-label={`Code ${m.code}`}>{[...m.code].map((c, i) => <span key={i} aria-hidden className="grid size-8 place-items-center rounded-md bg-mist font-extrabold text-ink shadow-[0_2px_0_var(--color-lilac)]">{c}</span>)}</p>
                      <dl className="flex gap-6 text-ink md:w-44 md:justify-end md:text-right">
                        <div><dt className="text-sm text-body">Students</dt><dd className="text-xl leading-tight font-extrabold tabular-nums">{m.students}</dd></div>
                        <div><dt className="text-sm text-body">Average</dt><dd className="text-xl leading-tight font-extrabold tabular-nums">{m.average === null ? "–" : `${m.average}%`}</dd></div>
                      </dl>
                      <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3 md:col-span-3">
                        <Link href={`/teach/mocks/${m.id}`} className="key px-3.5 text-sm">Edit</Link>
                        <Link href={`/teach/mocks/${m.id}/results`} className="key key-plain px-3.5 text-sm">Results</Link>
                        <CopyLink code={m.code} className="key key-plain px-3.5 text-sm" />
                        <span className="ml-auto text-sm"><MockMenu id={m.id} title={title} /></span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
            <div className="grid content-start gap-5 lg:col-span-4">
              <section className="panel">
                <h2 className="t-panel">{recent ? `${recent} ${recent === 1 ? "paper" : "papers"} in two weeks` : "No papers in two weeks"}</h2>
                <ol className="mt-3 flex h-32 items-end gap-1">
                  {days.map((d) => (
                    <li key={d.day} className="flex h-full flex-1 flex-col justify-end text-center" title={`${d.day}: ${d.papers}`}>
                      {d.papers > 0 && <span className="text-sm font-bold text-ink tabular-nums">{d.papers}</span>}
                      <span className={`rounded-t ${d.papers ? "bg-violet" : "bg-line"}`} style={{ height: d.papers ? `${(d.papers / most) * 75}%` : "0.25rem" }} />
                    </li>
                  ))}
                </ol>
                <p className="mt-1.5 flex justify-between text-sm"><span>{days[0].day}</span><span>Today</span></p>
              </section>
              <section className="panel">
                <h2 className="t-panel">Just handed in</h2>
                {latest.length ? (
                  <ul className="mt-2 divide-y divide-line">
                    {latest.map((a) => (
                      <li key={a.id}><Link href={`/results/${a.id}`} className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-mist">
                        <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-lilac font-extrabold text-ink uppercase">{a.name[0]}</span>
                        <span className="min-w-0 flex-1"><span className="block truncate font-bold text-ink">{a.name}</span><span className="block truncate text-sm">{a.title}, <LocalTime iso={a.at.getTime()} /></span></span>
                        <span className="font-extrabold text-ink tabular-nums">{Math.round((Math.max(0, a.score) / (a.out_of || 1)) * 100)}%</span>
                      </Link></li>
                    ))}
                  </ul>
                ) : <p className="mt-2 leading-relaxed">When a student submits, their name and score appear here first.</p>}
              </section>
            </div>
          </>
        )}
      </div>
    </>
  );
}
