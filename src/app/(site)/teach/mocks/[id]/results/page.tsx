import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Band from "@/components/Band";
import ClassTable, { type ClassRow } from "@/components/ClassTable";
import { CopyLink } from "@/components/MockActions";
import { requireUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { ownMock } from "@/lib/mocks-db";

export const metadata: Metadata = { title: "Class results" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, user = await requireUser(`/teach/mocks/${id}/results`, "teacher"), m = await ownMock(id, user.id);
  if (!m) notFound();
  const [rows, [{ sitting }]] = await Promise.all([
    query<ClassRow & { submitted: Date; answers: Record<string, number> }>(
      `select a.id, u.name, u.email, a.score, a.out_of as "outOf", a.qualified, a.late, a.submitted_at as submitted, extract(epoch from a.submitted_at - a.started_at)::float8 as seconds, a.answers
       from attempts a join users u on u.id = a.user_id where a.mock_id = $1 and a.submitted_at is not null and a.user_id <> $2 order by a.score desc, a.submitted_at limit 2000`,
      [id, user.id],
    ),
    query<{ sitting: number }>("select count(*)::int as sitting from attempts where mock_id = $1 and submitted_at is null and user_id <> $2", [id, user.id]),
  ]);
  const share = rows.map((r) => (Math.max(0, r.score) / r.outOf) * 100), pass = m.draft.passPercent !== null;
  const spread = Array.from({ length: 10 }, (_, i) => share.filter((p) => Math.min(9, Math.floor(p / 10)) === i).length);
  const average = rows.length ? `${Math.round(share.reduce((a, b) => a + b, 0) / rows.length)}%` : "None yet";
  const facts: [string, string | number][] = [
    ["Papers submitted", rows.length], ["Sitting now", sitting], ["Average", average],
    ["Best", rows.length ? `${rows[0].score} of ${rows[0].outOf}` : "None yet"],
    ...(pass ? [["Passed", `${rows.filter((r) => r.qualified).length} of ${rows.length}`] as [string, string]] : []),
  ];
  // Counted against the paper as it is now. Questions deleted since are left out.
  const questions = m.draft.sections
    .flatMap((s) => s.questions.map((q, i) => {
      const given = rows.map((r) => r.answers[q.id]).filter((a) => a !== undefined), right = given.filter((a) => a === q.answer).length;
      const wrong = q.options.map((o, k) => ({ o, n: k === q.answer ? 0 : given.filter((a) => a === k).length })).sort((a, b) => b.n - a.n)[0];
      return { id: q.id, where: `${s.name}, question ${i + 1}`, prompt: q.prompt, right, wrong: given.length - right, common: wrong.n ? wrong.o : null };
    }))
    .sort((a, b) => a.right - b.right || b.wrong - a.wrong);
  return (
    <>
      <Band
        title={m.title || "Untitled mock"}
        above={<Link href="/teach" className="inline-block py-2 font-semibold hover:underline">My mocks</Link>}
        shape={{ kind: "code", text: m.code }}
        label={`The test code ${m.code}, built from keys.`}
        facts={facts}
      >
        <div className="flex flex-wrap gap-3"><CopyLink code={m.code} label={`Copy link for ${m.code}`} className="key key-sun" /><Link href={`/teach/mocks/${id}`} className="key key-ghost">Edit mock</Link></div>
      </Band>
      {rows.length > 0 && (
        <section className="wrap pt-6">
          <div className="panel">
            <h2 className="t-panel">How the class spread out</h2>
            <p className="mt-1 text-sm">Papers in each tenth of the marks.{pass && ` The pass mark is ${m.draft.passPercent}%.`}</p>
            <ol className="mt-4 flex h-40 items-end gap-1.5 sm:gap-3">
              {spread.map((n, i) => (
                <li key={i} className="flex h-full flex-1 flex-col justify-end text-center">
                  {n > 0 && <span className="font-extrabold text-ink tabular-nums">{n}</span>}
                  <span className={`rounded-t-lg ${n ? (pass && (i + 1) * 10 <= m.draft.passPercent! ? "bg-[#ff7a68]" : "bg-violet") : "bg-line"}`} style={{ height: n ? `${(n / Math.max(...spread)) * 78}%` : "0.4rem" }} />
                  <span className="mt-2 text-sm font-semibold tabular-nums">{i * 10}<span className="max-sm:hidden"> to {(i + 1) * 10}%</span></span>
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}
      <div className="wrap grid grid-cols-[minmax(0,1fr)] gap-5 py-5">
        {rows.length ? (
          <>
            <ClassTable title={m.title} pass={pass} rows={rows.map((r) => ({ id: r.id, name: r.name, email: r.email, score: r.score, outOf: r.outOf, qualified: r.qualified, late: r.late, seconds: r.seconds, at: r.submitted.getTime() }))} />
            <section className="panel">
              <h2 className="t-panel">Hardest questions first</h2>
              <ol className="mt-4 grid gap-x-12 gap-y-5 lg:grid-cols-2">
                {questions.slice(0, 25).map((q) => (
                  <li key={q.id}>
                    <p className="flex justify-between gap-4 text-sm font-semibold"><span>{q.where}</span><span className="shrink-0 text-ink tabular-nums">{q.right} of {rows.length} correct</span></p>
                    <p className="mt-1 line-clamp-2 font-semibold text-ink">{q.prompt}</p>
                    <div className="mt-2 flex h-3 gap-0.5 overflow-hidden rounded-full bg-lilac/60" aria-hidden><span className="bg-[#1fa866]" style={{ width: `${(q.right / rows.length) * 100}%` }} /><span className="bg-[#e2503d]" style={{ width: `${(q.wrong / rows.length) * 100}%` }} /></div>
                    {q.common && <p className="mt-1.5 text-sm">Most common wrong answer: {q.common}</p>}
                  </li>
                ))}
              </ol>
            </section>
          </>
        ) : (
          <div className="panel"><h2 className="t-panel">No papers yet</h2><p className="mt-2 max-w-xl leading-relaxed">{m.published ? `Give your students the code ${m.code}. Scores appear here as soon as each paper is submitted.` : "Publish the mock first, then share its code with your students."}</p></div>
        )}
      </div>
    </>
  );
}
