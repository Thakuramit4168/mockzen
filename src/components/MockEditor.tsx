"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { EXAMS } from "@/lib/exams";
import { COLUMNS, importQuestions } from "@/lib/import-questions";
import { blankQuestion, blankSection, newKey, problems, questionProblem, size } from "@/lib/mock";
import type { MockDraft, MockSection, Passage, Question } from "@/lib/types";
import { CopyLink } from "./MockActions";
import Modal from "./Modal";
import { PassageView } from "./QuestionBody";

const LETTERS = "ABCDE";
const same = (a?: Passage, b?: Passage) => !!a && !!b && JSON.stringify(a) === JSON.stringify(b);

async function send(url: string, method: string, body: unknown): Promise<{ ok: boolean; data: { error?: string; questions?: Question[] } }> {
  try {
    const r = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    return { ok: r.ok, data: await r.json() };
  } catch {
    return { ok: false, data: { error: "The server could not be reached. Your changes are still on this page." } };
  }
}

export default function MockEditor({ id, code, live: startLive, initial }: { id: string; code: string; live: boolean; initial: MockDraft }) {
  const [d, setD] = useState(initial);
  const [at, setAt] = useState({ s: 0, q: 0 });
  const [tab, setTab] = useState<"questions" | "settings">("questions");
  const [live, setLive] = useState(startLive), [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(initial), [error, setError] = useState("");
  const [adding, setAdding] = useState<"import" | "bank" | null>(null), [checking, setChecking] = useState(false);
  const saving = useRef<Promise<unknown>>(Promise.resolve());
  const dirty = d !== saved;

  // Saves run one after another, so an older version can never land last.
  function save(draft: MockDraft) {
    const run = saving.current.then(async () => {
      const r = await send(`/api/mocks/${id}`, "PUT", draft);
      if (r.ok) setSaved(draft);
      setError(r.ok ? "" : (r.data.error ?? "Not saved."));
      return r.ok;
    });
    saving.current = run;
    return run;
  }
  useEffect(() => {
    if (!dirty) return;
    const t = setTimeout(() => save(d), 1200), warn = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener("beforeunload", warn);
    return () => {
      clearTimeout(t);
      removeEventListener("beforeunload", warn);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- save only uses refs, setters and the id
  }, [d, dirty]);

  const s = Math.min(at.s, d.sections.length - 1), section = d.sections[s], q = Math.min(at.q, section.questions.length - 1), question = section.questions[q];
  const total = size(d), issues = problems(d);
  const patch = (x: Partial<MockDraft>) => setD({ ...d, ...x });
  const setSection = (x: Partial<MockSection>) => patch({ sections: d.sections.map((y, i) => (i === s ? { ...y, ...x } : y)) });
  const setQuestion = (x: Partial<Question>) => setSection({ questions: section.questions.map((y, i) => (i === q ? { ...y, ...x } : y)) });
  const add = (list: Question[]) => {
    setSection({ questions: [...section.questions, ...list] });
    setAt({ s, q: section.questions.length });
    setAdding(null);
    setTab("questions");
  };
  /** Questions that share a passage keep sharing it when it is edited. */
  const setPassage = (p?: Passage) => setSection({ questions: section.questions.map((y, i) => (i === q || (p && same(y.passage, question.passage)) ? { ...y, passage: p } : y)) });
  const move = (by: number) => {
    const list = [...section.questions], [x] = list.splice(q, 1);
    list.splice(q + by, 0, x);
    setSection({ questions: list });
    setAt({ s, q: q + by });
  };

  async function publish(on: boolean) {
    if (on && issues.length) return setChecking(true);
    setBusy(true);
    if (!dirty || (await save(d))) {
      const r = await send(`/api/mocks/${id}`, "PATCH", { published: on });
      if (r.ok) setLive(on);
      setError(r.ok ? "" : (r.data.error ?? "That did not work. Try again."));
      if (r.ok && on) setChecking(true);
    }
    setBusy(false);
  }

  return (
    <main className="flex min-h-dvh flex-col bg-mist lg:h-dvh">
      <header className="flex flex-wrap items-center gap-x-4 gap-y-2.5 bg-ink px-4 py-3 text-white sm:px-6">
        <Link href="/teach" className="py-2 font-semibold text-lilac hover:text-white">My mocks</Link>
        <input aria-label="Mock title" value={d.title} maxLength={120} placeholder="Name this mock" onChange={(e) => patch({ title: e.target.value })} className="min-h-11 min-w-0 flex-1 basis-56 rounded-lg bg-white/10 px-3.5 text-lg font-bold text-white placeholder:text-lilac/70 max-sm:order-last max-sm:basis-full" />
        <p role="status" className="text-sm font-semibold text-lilac max-sm:ml-auto">{error ? "Not saved" : dirty ? "Saving" : "Saved"}</p>
        <Link href={`/mock/${code}`} target="_blank" className="hidden min-h-11 items-center rounded-lg bg-white/15 px-4 font-semibold hover:bg-white/25 md:inline-flex">Try it</Link>
        <button type="button" className="key" disabled={busy} onClick={() => publish(!live)}>{live ? "Take offline" : "Publish"}</button>
      </header>
      {error && <p role="alert" className="flex flex-wrap items-center justify-between gap-3 bg-no-soft px-4 py-3 font-semibold text-ink sm:px-6">{error}<button type="button" className="underline" onClick={() => save(d)}>Save again</button></p>}
      <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] lg:grid-cols-[21rem_minmax(0,1fr)]">
        <aside className="flex min-h-0 flex-col gap-5 border-line bg-white p-5 lg:overflow-y-auto lg:border-r">
          <div role="tablist" aria-label="Editor" className="grid grid-cols-2 gap-1 rounded-xl bg-mist p-1">
            {(["questions", "settings"] as const).map((t) => <button key={t} role="tab" type="button" aria-selected={tab === t} onClick={() => setTab(t)} className="min-h-11 rounded-lg font-bold text-ink capitalize aria-selected:bg-white aria-selected:shadow-sm">{t}</button>)}
          </div>
          <p className="text-sm font-semibold tabular-nums">{total.questions} questions, {total.marks} marks, {total.minutes} min. Code <span className="font-extrabold tracking-widest text-ink">{code}</span></p>
          {d.sections.map((x, i) => (
            <section key={x.id}>
              <h2 className="text-base">
                <button type="button" onClick={() => { setAt({ s: i, q: 0 }); setTab("questions"); }} aria-current={i === s ? "true" : undefined} className="flex min-h-11 w-full items-center justify-between gap-3 rounded-lg px-3 text-left font-bold hover:bg-mist aria-[current]:bg-lilac">
                  <span className="min-w-0 truncate">{x.name || "Unnamed section"}</span><span className="text-sm tabular-nums">{x.minutes} min</span>
                </button>
              </h2>
              {i === s && (
                <div className="mt-2.5 grid grid-cols-7 gap-1.5 lg:grid-cols-6">
                  {x.questions.map((y, j) => {
                    const p = questionProblem(y);
                    return <button key={y.id} type="button" title={p ?? undefined} aria-label={`Question ${j + 1}${p ? `, ${p}` : ""}`} aria-current={j === q ? "true" : undefined} onClick={() => { setAt({ s, q: j }); setTab("questions"); }} className={`grid h-10 place-items-center rounded-lg text-sm font-bold tabular-nums shadow-[0_2px_0_#24164f33] ${p ? "bg-no-soft text-no" : "bg-ok text-white"} ${j === q ? "outline-3 outline-offset-1 outline-amber" : ""}`}>{j + 1}</button>;
                  })}
                  <button type="button" aria-label="Add a question" onClick={() => add([blankQuestion()])} className="grid h-10 place-items-center rounded-lg border-2 border-dashed border-lilac text-lg font-bold text-violet hover:bg-mist">+</button>
                </div>
              )}
            </section>
          ))}
          {d.sections.length < 8 && <button type="button" className="min-h-11 rounded-lg px-3 text-left font-semibold text-violet hover:bg-mist" onClick={() => { patch({ sections: [...d.sections, blankSection(`Section ${d.sections.length + 1}`)] }); setAt({ s: d.sections.length, q: 0 }); setTab("questions"); }}>Add a section</button>}
        </aside>

        <div className="min-h-0 lg:overflow-y-auto">
          {tab === "settings" ? (
            <Settings d={d} patch={patch} />
          ) : (
            <div className="px-4 py-6 sm:px-8">
              <div className="grid items-end gap-4 sm:grid-cols-[minmax(0,1fr)_7rem_9rem_auto]">
                <label className="grid gap-1.5 text-sm font-semibold text-ink">Section name<input className="field" maxLength={80} value={section.name} onChange={(e) => setSection({ name: e.target.value })} /></label>
                <NumberField key={`${section.id}m`} label="Minutes" value={section.minutes} min={1} max={300} step={1} onChange={(minutes) => setSection({ minutes })} />
                <NumberField key={`${section.id}e`} label="Marks each" value={section.each} min={0.25} max={100} step={0.25} onChange={(each) => setSection({ each })} />
                {d.sections.length > 1 && <button type="button" className="min-h-11 px-2 font-semibold text-no hover:underline" onClick={() => { if (section.questions.length && !confirm(`Remove ${section.name || "this section"} and its ${section.questions.length} questions?`)) return; patch({ sections: d.sections.filter((_, i) => i !== s) }); setAt({ s: 0, q: 0 }); }}>Remove section</button>}
              </div>
              <div className="mt-5 flex flex-wrap gap-3">
                <button type="button" className="key" onClick={() => add([blankQuestion()])}>Add a question</button>
                <button type="button" className="key key-plain" onClick={() => setAdding("import")}>Paste from Excel</button>
                <button type="button" className="key key-plain" onClick={() => setAdding("bank")}>Generate a set</button>
              </div>
              {question ? (
                <QuestionEditor key={question.id} q={question} n={q} section={section} onChange={setQuestion} onPassage={setPassage} />
              ) : (
                <div className="mt-5 panel"><h2 className="t-panel">This section has no questions yet</h2><p className="mt-2 max-w-xl leading-relaxed">Type one in, paste a whole sheet from Excel or Google Sheets, or generate a quant or reasoning set with worked solutions.</p></div>
              )}
              {question && (
                <div className="mt-5 flex flex-wrap items-center gap-x-2 gap-y-1 pb-8">
                  <button type="button" className="min-h-11 px-3 font-semibold text-ink hover:underline disabled:opacity-40" disabled={q === 0} onClick={() => move(-1)}>Move earlier</button>
                  <button type="button" className="min-h-11 px-3 font-semibold text-ink hover:underline disabled:opacity-40" disabled={q === section.questions.length - 1} onClick={() => move(1)}>Move later</button>
                  <button type="button" className="min-h-11 px-3 font-semibold text-ink hover:underline" onClick={() => { const list = [...section.questions]; list.splice(q + 1, 0, { ...question, id: newKey() }); setSection({ questions: list }); setAt({ s, q: q + 1 }); }}>Duplicate</button>
                  <button type="button" className="min-h-11 px-3 font-semibold text-no hover:underline" onClick={() => { if (question.prompt && !confirm(`Delete question ${q + 1}?`)) return; setSection({ questions: section.questions.filter((_, i) => i !== q) }); setAt({ s, q: Math.max(0, q - 1) }); }}>Delete</button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
      {adding === "import" && <Modal wide label="Paste questions" onClose={() => setAdding(null)}><Importer onAdd={add} /></Modal>}
      {adding === "bank" && <Modal label="Generate a set" onClose={() => setAdding(null)}><Bank onAdd={add} /></Modal>}
      {checking && (
        <Modal label={live ? "Published" : "Before you publish"} onClose={() => setChecking(false)}>
          <div className="p-7">
            {live ? (
              <>
                <h2 className="t-panel">Your mock is live</h2>
                <p className="mt-2">Give students this code, or send them the link.</p>
                <p className="mt-5 rounded-xl bg-lilac p-5 text-center text-4xl font-extrabold tracking-[0.2em] text-ink">{code}</p>
                <div className="mt-6 flex flex-wrap gap-3"><CopyLink code={code} className="key" /><Link href={`/teach/mocks/${id}/results`} className="key key-plain">See results</Link></div>
              </>
            ) : (
              <>
                <h2 className="t-panel">Fix {issues.length === 1 ? "this" : `these ${issues.length} things`} first</h2>
                <ul className="mt-4 grid gap-1">
                  {issues.map((p) => <li key={p.text}><button type="button" className="min-h-11 w-full rounded-lg px-3 py-2 text-left font-semibold text-ink hover:bg-mist" onClick={() => { if (p.section !== undefined) setAt({ s: p.section, q: p.question ?? 0 }); setTab(p.section === undefined ? "settings" : "questions"); setChecking(false); }}>{p.text}</button></li>)}
                </ul>
              </>
            )}
          </div>
        </Modal>
      )}
    </main>
  );
}

/** Keeps what is being typed, and passes on only numbers inside the limits. */
function NumberField({ label, value, min, max, step, onChange }: { label: string; value: number | null; min: number; max: number; step: number; onChange: (n: number) => void }) {
  const [text, setText] = useState(String(value ?? "")), n = Number(text), ok = text !== "" && n >= min && n <= max && (step < 1 || Number.isInteger(n));
  return (
    <label className="grid gap-1.5 text-sm font-semibold text-ink">
      {label}
      <input className={`field ${ok ? "" : "border-no"}`} type="number" inputMode="decimal" min={min} max={max} step={step} value={text} aria-invalid={!ok} onBlur={() => !ok && setText(String(value ?? min))}
        onChange={(e) => {
          setText(e.target.value);
          const v = Number(e.target.value);
          if (e.target.value !== "" && v >= min && v <= max && (step < 1 || Number.isInteger(v))) onChange(v);
        }}
      />
    </label>
  );
}

function QuestionEditor({ q, n, section, onChange, onPassage }: { q: Question; n: number; section: MockSection; onChange: (x: Partial<Question>) => void; onPassage: (p?: Passage) => void }) {
  const previous = section.questions[n - 1]?.passage, sharing = section.questions.filter((x) => same(x.passage, q.passage)).length;
  const p = q.passage, data = p?.table || p?.chart || p?.points;
  return (
    <div className="mt-6 grid grid-cols-[minmax(0,1fr)] items-start gap-5 xl:grid-cols-2">
      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 panel">
        <h2 className="text-xl font-extrabold">Question {n + 1}</h2>
        <label className="grid gap-1.5 font-semibold text-ink">Question<textarea className="field min-h-28 leading-relaxed" maxLength={4000} value={q.prompt} onChange={(e) => onChange({ prompt: e.target.value })} /></label>
        <fieldset className="min-w-0">
          <legend className="font-semibold text-ink">Options. Select the correct one.</legend>
          <div className="mt-2 grid gap-2.5">
            {q.options.map((o, i) => (
              <div key={i} className={`flex items-center gap-2.5 rounded-xl border-[1.5px] pr-2 pl-3.5 ${q.answer === i ? "border-ok bg-ok-soft" : "border-line"}`}>
                <input type="radio" name={`answer-${q.id}`} aria-label={`Option ${LETTERS[i]} is correct`} checked={q.answer === i} onChange={() => onChange({ answer: i })} className="size-5 shrink-0 accent-ok" />
                <span aria-hidden className="font-bold text-ink">{LETTERS[i]}</span>
                <input aria-label={`Option ${LETTERS[i]}`} value={o} maxLength={600} onChange={(e) => onChange({ options: q.options.map((x, j) => (j === i ? e.target.value : x)) })} className="min-h-11 min-w-0 flex-1 rounded-lg bg-transparent px-1.5 font-medium text-ink" />
                {q.options.length > 2 && <button type="button" aria-label={`Remove option ${LETTERS[i]}`} className="grid size-11 shrink-0 place-items-center rounded-lg text-xl text-body hover:bg-mist" onClick={() => onChange({ options: q.options.filter((_, j) => j !== i), answer: q.answer === i ? -1 : q.answer > i ? q.answer - 1 : q.answer })}>×</button>}
              </div>
            ))}
          </div>
          {q.options.length < 5 && <button type="button" className="mt-2 min-h-11 px-1 font-semibold text-violet hover:underline" onClick={() => onChange({ options: [...q.options, ""] })}>Add an option</button>}
        </fieldset>
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 panel">
        <label className="grid gap-1.5 font-semibold text-ink">Solution, shown after the test<textarea className="field min-h-24 leading-relaxed" maxLength={4000} value={q.solution} onChange={(e) => onChange({ solution: e.target.value })} /></label>
        <label className="grid gap-1.5 font-semibold text-ink">Topic, for the weak-topic report<input className="field" maxLength={80} placeholder="Percentage" value={q.topic} onChange={(e) => onChange({ topic: e.target.value })} /></label>
        {data ? (
          <div className="rounded-xl bg-mist p-4"><PassageView p={p!} /><button type="button" className="mt-3 min-h-11 font-semibold text-no hover:underline" onClick={() => onChange({ passage: undefined })}>Remove this data from the question</button></div>
        ) : (
          <div>
            <label className="grid gap-1.5 font-semibold text-ink">
              Passage or shared information
              <textarea className="field min-h-40 leading-relaxed" maxLength={12000} placeholder="Leave empty if the question stands alone" value={p?.text ?? ""} onChange={(e) => onPassage(e.target.value ? { directions: p?.directions ?? "Read the following and answer the questions.", text: e.target.value } : undefined)} />
            </label>
            {sharing > 1 && <p className="mt-1.5 text-sm">Shared by {sharing} questions. Editing it here changes all of them.</p>}
            {!p && previous && <button type="button" className="mt-1.5 min-h-11 font-semibold text-violet hover:underline" onClick={() => onPassage(previous)}>Use the passage from question {n}</button>}
          </div>
        )}
      </div>
    </div>
  );
}

const toLocal = (iso: string | null) => {
  if (!iso) return "";
  const t = new Date(iso);
  return new Date(t.getTime() - t.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
};
function Settings({ d, patch }: { d: MockDraft; patch: (x: Partial<MockDraft>) => void }) {
  const time = (label: string, k: "opensAt" | "closesAt") => (
    <label className="grid gap-1.5 font-semibold text-ink">{label}<input type="datetime-local" className="field" value={toLocal(d[k])} onChange={(e) => patch({ [k]: e.target.value ? new Date(e.target.value).toISOString() : null })} /></label>
  );
  const toggle = (k: "listed" | "strict" | "reveal", title: string, text: string) => (
    <label className="flex cursor-pointer items-start gap-3.5 rounded-xl border-[1.5px] border-line p-4">
      <input type="checkbox" checked={d[k]} onChange={(e) => patch({ [k]: e.target.checked })} className="mt-0.5 size-5 shrink-0 accent-violet" />
      <span><span className="font-semibold text-ink">{title}</span><br />{text}</span>
    </label>
  );
  return (
    <div className="grid items-start gap-5 px-4 py-6 sm:px-8 xl:grid-cols-2">
      <section className="grid gap-5 panel">
        <h2 className="text-xl font-extrabold">Rules</h2>
        <label className="grid gap-1.5 font-semibold text-ink">Instructions for students<textarea className="field min-h-28 leading-relaxed" maxLength={1000} value={d.description} onChange={(e) => patch({ description: e.target.value })} /></label>
        <div className="grid gap-5 sm:grid-cols-3">
          <label className="grid gap-1.5 font-semibold text-ink">
            Wrong answer
            <select className="field" value={d.negative} onChange={(e) => patch({ negative: +e.target.value })}>
              {[[0, "No penalty"], [0.25, "Minus 1/4"], [0.33, "Minus 1/3"], [0.5, "Minus 1/2"], [1, "Minus full marks"]].map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </label>
          <label className="grid gap-1.5 font-semibold text-ink">
            Pass mark
            <select className="field" value={d.passPercent ?? ""} onChange={(e) => patch({ passPercent: e.target.value ? +e.target.value : null })}>
              <option value="">None</option>
              {Array.from({ length: 17 }, (_, i) => 10 + i * 5).map((v) => <option key={v} value={v}>{v}%</option>)}
            </select>
          </label>
          <label className="grid gap-1.5 font-semibold text-ink">
            Attempts
            <select className="field" value={d.maxAttempts ?? ""} onChange={(e) => patch({ maxAttempts: e.target.value ? +e.target.value : null })}>
              <option value="">No limit</option>
              {[1, 2, 3, 5, 10].map((v) => <option key={v} value={v}>{v}</option>)}
            </select>
          </label>
        </div>
      </section>
      <section className="grid gap-5 panel">
        <h2 className="text-xl font-extrabold">Who and when</h2>
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">{time("Opens", "opensAt")}{time("Closes", "closesAt")}</div>
        <p className="-mt-2 text-sm">Leave these empty to keep the mock open for as long as it is published. Anyone who has started by the closing time can finish.</p>
        {toggle("listed", "Show in the public library", "Every Mockzen user can find and take it. Otherwise only people with the code can.")}
        {toggle("strict", "Lock sections to the clock", "Each section stays open until its time runs out. Otherwise students can move on early.")}
        {toggle("reveal", "Show answers after submitting", "Turn this off while other batches still have to sit the same paper.")}
      </section>
    </div>
  );
}

function Importer({ onAdd }: { onAdd: (q: Question[]) => void }) {
  const [text, setText] = useState("");
  const { questions, errors } = importQuestions(text);
  const template = () => {
    const rows = [COLUMNS, ["What is 25% of 480?", "100", "110", "120", "125", "140", "C", "480 / 4 = 120", "Percentage", ""]];
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["\uFEFF" + rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(",")).join("\r\n")], { type: "text/csv" }));
    a.download = "mockzen-questions.csv";
    a.click();
    URL.revokeObjectURL(a.href);
  };
  return (
    <div className="px-6 pb-7">
      <h2 className="t-panel">Paste questions from a spreadsheet</h2>
      <p className="mt-2 leading-relaxed">Copy the rows in Excel or Google Sheets and paste them below. The columns are {COLUMNS.join(", ")}. The last five can be empty, except Answer, which is A to E.</p>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button type="button" className="key key-plain" onClick={template}>Download a template</button>
        <label className="key key-plain cursor-pointer has-focus-visible:outline-3 has-focus-visible:outline-violet">Choose a CSV file<input type="file" accept=".csv,.tsv,.txt,text/csv" className="sr-only" onChange={async (e) => setText((await e.target.files?.[0]?.text()) ?? "")} /></label>
      </div>
      <textarea aria-label="Rows" className="field mt-4 min-h-52 text-sm leading-relaxed whitespace-pre" value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} />
      {text.trim() && (
        <div className="mt-4" role="status">
          <p className="font-bold text-ink">{questions.length} {questions.length === 1 ? "question" : "questions"} ready{errors.length > 0 && `, ${errors.length} ${errors.length === 1 ? "row" : "rows"} with a problem`}</p>
          {errors.length > 0 && <ul className="mt-2 max-h-40 overflow-y-auto rounded-xl bg-no-soft p-4 text-ink">{errors.map((e) => <li key={e}>{e}</li>)}</ul>}
          {questions[0] && <p className="mt-3 rounded-xl bg-mist p-4 text-ink"><strong>First one:</strong> {questions[0].prompt} <strong>Answer:</strong> {questions[0].options[questions[0].answer]}</p>}
        </div>
      )}
      <button type="button" className="key mt-5" disabled={!questions.length} onClick={() => onAdd(questions)}>{questions.length ? `Add ${questions.length} ${questions.length === 1 ? "question" : "questions"}` : "Add questions"}</button>
    </div>
  );
}

function Bank({ onAdd }: { onAdd: (q: Question[]) => void }) {
  const [kind, setKind] = useState("quant"), [exam, setExam] = useState("po-prelims"), [busy, setBusy] = useState(false), [error, setError] = useState("");
  return (
    <div className="p-7">
      <h2 className="t-panel">Generate a set</h2>
      <p className="mt-2 leading-relaxed">You get new questions every time, with answers and worked solutions. Edit or delete any of them afterwards.</p>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <label className="grid gap-1.5 font-semibold text-ink">Subject<select className="field" value={kind} onChange={(e) => setKind(e.target.value)}><option value="quant">Quantitative aptitude</option><option value="reasoning">Reasoning</option></select></label>
        <label className="grid gap-1.5 font-semibold text-ink">Level<select className="field" value={exam} onChange={(e) => setExam(e.target.value)}>{EXAMS.map((e) => <option key={e.id} value={e.id}>{e.title}</option>)}</select></label>
      </div>
      {error && <p role="alert" className="mt-4 font-semibold text-no">{error}</p>}
      <button type="button" className="key mt-6" disabled={busy} onClick={async () => {
        setBusy(true);
        const r = await send("/api/bank", "POST", { kind, exam });
        if (r.ok) return onAdd(r.data.questions!);
        setError(r.data.error ?? "Try again.");
        setBusy(false);
      }}>{busy ? "Generating" : `Add ${EXAMS.find((e) => e.id === exam)!.sections.find((x) => x.id === kind)!.questions} questions`}</button>
    </div>
  );
}
