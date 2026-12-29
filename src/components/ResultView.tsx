"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Attempt } from "@/lib/types";
import Palette3D, { type Tile } from "./Palette3D";
import { PassageView } from "./QuestionBody";

type Item = Attempt["result"]["review"][number];
type Outcome = "correct" | "wrong" | "skipped";
const outcome = (q: Item): Outcome => (q.chosen === null ? "skipped" : q.chosen === q.answer ? "correct" : "wrong");
const TILE: Record<Outcome, Tile> = { correct: "answered", wrong: "missed", skipped: "unseen" };
const DOT: Record<Outcome, string> = { correct: "bg-[#1fa866]", wrong: "bg-[#e2503d]", skipped: "bg-white ring-1 ring-inset ring-body/40" };
const mmss = (s: number) => (s >= 60 ? `${Math.floor(s / 60)}m ${Math.floor(s % 60)}s` : `${Math.round(s)}s`);

function topicStats(a: Attempt) {
  const by = new Map<string, { topic: string; total: number; correct: number; wrong: number; time: number }>();
  for (const q of a.result.review) {
    const t = by.get(q.topic || "Other questions") ?? { topic: q.topic || "Other questions", total: 0, correct: 0, wrong: 0, time: 0 }, o = outcome(q);
    t.total++;
    t.time += a.times[q.id] ?? 0;
    if (o !== "skipped") t[o]++;
    by.set(t.topic, t);
  }
  return [...by.values()].sort((x, y) => x.correct / x.total - y.correct / y.total || y.total - x.total);
}

export default function ResultView({ a }: { a: Attempt }) {
  const r = a.result, open = r.review.length > 0, n = r.sections.reduce((t, s) => t + s.total, 0);
  const tally = { correct: 0, wrong: 0, skipped: 0 };
  for (const s of r.sections) {
    tally.correct += s.correct;
    tally.wrong += s.wrong;
    tally.skipped += s.skipped;
  }
  const tried = tally.correct + tally.wrong, cols = n > 120 ? 17 : n > 60 ? 10 : 8;
  const gap = r.cutoff ? +Math.abs(r.score - r.cutoff.value).toFixed(2) : 0;
  const unit = gap === 1 ? "mark" : "marks";
  const facts: [string, string][] = [
    ["Score", `${r.score} / ${r.outOf}`],
    ...(r.cutoff ? [[a.examId ? "Cut-off" : "Pass mark", String(r.cutoff.value)] as [string, string]] : []),
    ["Attempted", `${tried} / ${n}`],
    ...(a.rank ? [["Rank", `${a.rank.place} of ${a.rank.of}`] as [string, string]] : []),
    ["Accuracy", tried ? `${Math.round((tally.correct / tried) * 100)}%` : "0%"],
  ];
  const who = a.candidate ?? "You", line = a.examId ? "cut-off" : "pass mark";
  const headline = !r.cutoff ? `${who} scored ${r.score} out of ${r.outOf}` : !r.qualified ? `${who} ${a.candidate ? "was" : "were"} ${gap} ${unit} short of the ${line}` : gap ? `${who} cleared the ${line} by ${gap} ${unit}` : `${who} reached the ${line} exactly`;

  return (
    <>
      <section className="ground overflow-hidden bg-violet text-white">
        <div className="wrap grid items-center gap-6 py-6 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <p className="font-semibold">{a.title}</p>
            <h1 className="mt-2 t-page">{headline}</h1>
            <dl className="mt-5 grid grid-cols-2 gap-4 sm:flex sm:flex-wrap sm:gap-8">
              {facts.map(([k, v]) => <div key={k}><dt className="text-sm font-semibold text-white/85">{k}</dt><dd className="text-2xl font-extrabold tabular-nums">{v}</dd></div>)}
            </dl>
            {r.cutoff && <p className="mt-5 max-w-lg text-sm">{r.cutoff.label}. {r.cutoff.note}</p>}
            {!open && <p className="mt-5 max-w-lg font-semibold">Your teacher has kept the answers and solutions hidden for this mock.</p>}
            <div className="mt-5 flex flex-wrap gap-2.5">
              {r.qualified && a.examId && <Link href={`/interview?attempt=${a.id}`} className="key key-sun px-6">Enter the interview room</Link>}
              {open && <a href="#solutions" className={`key px-6 ${r.qualified && a.examId ? "key-ghost" : "key-sun"}`}>Review solutions</a>}
              {!a.candidate && <Link href="/mocks" className="key key-ghost px-6">Take another mock</Link>}
            </div>
          </div>
          <div>
            <Palette3D tiles={open ? r.review.map((q) => TILE[outcome(q)]) : r.sections.flatMap((s) => [...Array<Tile>(s.correct).fill("answered"), ...Array<Tile>(s.wrong).fill("missed"), ...Array<Tile>(s.skipped).fill("unseen")])} cols={Math.min(cols, n)} celebrate={r.qualified} label={`Your paper as a palette: ${tally.correct} correct, ${tally.wrong} wrong, ${tally.skipped} skipped.`} className="h-[16rem] sm:h-[21rem]" />
            <ul className="flex justify-center gap-6 text-sm font-semibold">
              {(Object.keys(tally) as Outcome[]).map((k) => <li key={k} className="flex items-center gap-2"><span className={`size-3.5 rounded ${DOT[k]}`} />{tally[k]} {k}</li>)}
            </ul>
          </div>
        </div>
      </section>

      <div className="wrap grid grid-cols-[minmax(0,1fr)] gap-5 py-6">
        <section className="panel">
          <h2 className="t-panel">Section scores</h2>
          <div className="mt-4 overflow-x-auto rounded-xl border border-line">
            <table className="w-full min-w-[36rem] text-left tabular-nums">
              <thead className="bg-mist text-sm text-ink"><tr>{["Section", "Score", "Correct", "Wrong", "Skipped", ...(open ? ["Time used"] : [])].map((h) => <th key={h} className="p-3.5">{h}</th>)}</tr></thead>
              <tbody>
                {r.sections.map((s) => (
                  <tr key={s.id} className="border-t border-line">
                    <td className="p-3.5 font-semibold text-ink">{s.name}</td>
                    <td className="p-3.5 font-bold whitespace-nowrap text-ink">{s.score} / {s.marks}</td>
                    <td className="p-3.5">{s.correct}</td>
                    <td className="p-3.5">{s.wrong}</td>
                    <td className="p-3.5">{s.skipped}</td>
                    {open && <td className="p-3.5">{mmss(r.review.reduce((t, q) => (q.sectionId === s.id ? t + (a.times[q.id] ?? 0) : t), 0))}</td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {open && <section className="panel">
          <h2 className="t-panel">Weakest topics first</h2>
          <ul className="mt-5 grid gap-x-12 gap-y-5 md:grid-cols-2 xl:grid-cols-3">
            {topicStats(a).map((t) => (
              <li key={t.topic}>
                <p className="flex justify-between gap-4 text-sm"><span className="font-bold text-ink">{t.topic}</span><span className="shrink-0 tabular-nums">{t.correct} of {t.total} correct, {mmss(t.time)}</span></p>
                <div className="mt-2 flex h-3 gap-0.5 overflow-hidden rounded-full bg-lilac/50" aria-hidden>
                  <span className={DOT.correct} style={{ width: `${(t.correct / t.total) * 100}%` }} />
                  <span className={DOT.wrong} style={{ width: `${(t.wrong / t.total) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </section>}

        {a.writing.length > 0 && <Descriptive a={a} />}
        {open && <Review a={a} />}
      </div>
    </>
  );
}

function Descriptive({ a }: { a: Attempt }) {
  const router = useRouter(), saved = a.writingFeedback;
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  const written = a.writing.some((w) => w.text.trim());
  const evaluate = async () => {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/evaluate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ attemptId: a.id }) });
      const data = await res.json();
      if (res.ok) router.refresh();
      else setError(data.code === "not_configured" ? "AI marking is not switched on yet. The site owner needs to add an Anthropic API key to the server." : data.error);
    } catch {
      setError("The server could not be reached. Try again.");
    }
    setBusy(false);
  };
  return (
    <section className="panel">
      <h2 className="t-panel">Descriptive paper</h2>
      <p className="mt-2 max-w-2xl">Marked separately by AI and not counted in the score above.</p>
      {!written && <p className="mt-4 font-semibold text-ink">You did not write an answer in this attempt.</p>}
      {written && !saved && <button type="button" className="key mt-5" disabled={busy} onClick={evaluate}>{busy ? "Marking your answers" : "Mark my answers"}</button>}
      {error && <p role="alert" className="mt-4 font-semibold text-no">{error}</p>}
      {saved && (
        <div className="mt-5 grid gap-4">
          {a.writing.map(({ task }, i) => {
            const t = saved.tasks[i];
            return t && (
              <article key={task.id} className="rounded-2xl border border-line p-5 leading-relaxed">
                <h3 className="flex justify-between gap-4 text-lg font-bold"><span>{task.kind}</span><span className="tabular-nums">{Math.max(0, Math.min(t.marks, task.marks))} / {task.marks}</span></h3>
                <p className="mt-2"><strong className="text-ink">What worked:</strong> {t.strengths}</p>
                <p className="mt-2"><strong className="text-ink">What to change:</strong> {t.improve}</p>
              </article>
            );
          })}
          <p className="max-w-3xl leading-relaxed">{saved.overall}</p>
        </div>
      )}
    </section>
  );
}

const PAGE = 10;
const FILTERS = ["all", "wrong", "skipped", "correct"] as const;

function Review({ a }: { a: Attempt }) {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("all");
  const [section, setSection] = useState<string>("all");
  const [shown, setShown] = useState(PAGE);
  const inSection = a.result.review.filter((q) => section === "all" || q.sectionId === section);
  const pick = (f: (typeof FILTERS)[number]) => (f === "all" ? inSection : inSection.filter((q) => outcome(q) === f));
  const list = pick(filter);
  return (
    <section id="solutions" className="panel">
      <h2 className="t-panel">Solutions</h2>
      <div className="mt-5 flex flex-wrap gap-3">
        <div role="group" aria-label="Filter by result" className="flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <button key={f} type="button" aria-pressed={filter === f} onClick={() => { setFilter(f); setShown(PAGE); }} className="min-h-11 rounded-lg bg-mist px-4 font-semibold text-ink capitalize hover:bg-lilac aria-pressed:bg-ink aria-pressed:text-white">
              {f} {pick(f).length}
            </button>
          ))}
        </div>
        {a.result.sections.length > 1 && (
          <select aria-label="Section" className="field max-w-xs" value={section} onChange={(e) => { setSection(e.target.value as string); setShown(PAGE); }}>
            <option value="all">All sections</option>
            {a.result.sections.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        )}
      </div>
      {!list.length && <p className="mt-6">No questions match this filter.</p>}
      <ol className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-5">
        {list.slice(0, shown).map((q, i) => {
          // A shared passage opens on its first question only.
          const repeat = i > 0 && JSON.stringify(list[i - 1].passage) === JSON.stringify(q.passage);
          return <Solved key={q.id} q={q} open={!repeat} number={a.result.review.filter((x) => x.sectionId === q.sectionId).indexOf(q) + 1} time={a.times[q.id] ?? 0} name={a.result.sections.find((s) => s.id === q.sectionId)?.name ?? ""} />;
        })}
      </ol>
      {shown < list.length && <button type="button" className="key key-plain mt-6" onClick={() => setShown(shown + 20)}>Show more ({list.length - shown} left)</button>}
    </section>
  );
}

function Solved({ q, number, open, time, name }: { q: Item; number: number; open: boolean; time: number; name: string }) {
  const o = outcome(q);
  return (
    <li className="rounded-xl border border-line p-4 sm:p-5">
      <p className="flex flex-wrap justify-between gap-2 text-sm font-semibold">
        <span>{name}, question {number}{q.topic && ` (${q.topic})`}</span>
        <span className={`capitalize ${o === "correct" ? "text-ok" : o === "wrong" ? "text-no" : ""}`}>{o}, {mmss(time)}</span>
      </p>
      {q.passage && (
        <details className="mt-4 rounded-xl bg-mist p-4" open={open}>
          <summary className="font-semibold text-ink">Passage or data</summary>
          <div className="mt-3"><PassageView p={q.passage} /></div>
        </details>
      )}
      <p className="mt-4 leading-relaxed font-semibold whitespace-pre-line text-ink">{q.prompt}</p>
      <ul className="mt-4 grid gap-2">
        {q.options.map((x, j) => {
          const right = j === q.answer, mine = j === q.chosen;
          return (
            <li key={j} className={`flex flex-wrap justify-between gap-x-4 rounded-lg px-4 py-2.5 font-medium text-ink ${right ? "bg-ok-soft" : mine ? "bg-no-soft" : "bg-mist/60"}`}>
              {x}
              {(right || mine) && <span className="text-sm font-bold">{right ? (mine ? "Your answer, correct" : "Correct answer") : "Your answer"}</span>}
            </li>
          );
        })}
      </ul>
      {q.solution && <p className="mt-4 leading-relaxed whitespace-pre-line"><strong className="text-ink">Solution:</strong> {q.solution}</p>}
    </li>
  );
}
