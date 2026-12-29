"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useReducer, useRef, useState, useSyncExternalStore } from "react";
import { CATEGORIES, CLERK_STATES, DEFAULT_STATE } from "@/lib/exams";
import { readJson, useStored, writeJson } from "@/lib/store";
import type { Category, PublicPaper, PublicSection, SubmitBody, WritingTask } from "@/lib/types";
import KeyStage from "./KeyStage";
import LocalTime from "./LocalTime";
import Modal from "./Modal";
import { PassageView } from "./QuestionBody";

interface Session {
  attemptId: string;
  category: Category;
  state: string;
  strict: boolean;
  section: number;
  /** Clock time at which the current section closes. */
  endsAt: number;
  /** Open item in each section. */
  at: number[];
  answers: Record<string, number>;
  marked: Record<string, true>;
  seen: Record<string, true>;
  times: Record<string, number>;
  writing: Record<string, { choice: number; text: string }>;
  now: number;
  finished: boolean;
}
type Action =
  | { type: "tick"; now: number }
  | { type: "answer"; id: string; option: number | null }
  | { type: "go"; index: number }
  | { type: "mark"; id: string; on: boolean }
  | { type: "write"; id: string; choice: number; text: string }
  | { type: "next-section"; now: number }
  | { type: "finish" };

const MINUTE = 60_000;
const items = (s: PublicSection): { id: string }[] => s.tasks ?? s.questions;
const clock = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
};
function without<T>(o: Record<string, T>, key: string): Record<string, T> {
  const copy = { ...o };
  delete copy[key];
  return copy;
}

function makeReducer(paper: PublicPaper) {
  const openId = (s: Session) => items(paper.sections[s.section])[s.at[s.section]].id;
  const visit = (s: Session): Session => ({ ...s, seen: { ...s.seen, [openId(s)]: true } });
  return function reduce(s: Session, a: Action): Session {
    if (s.finished) return s;
    switch (a.type) {
      case "tick": {
        // Several sections can lapse at once if the page was closed for a while.
        let { section, endsAt } = s;
        while (a.now >= endsAt && section < paper.sections.length - 1) endsAt += paper.sections[++section].minutes * MINUTE;
        if (section !== s.section) return visit({ ...s, section, endsAt, now: a.now, finished: a.now >= endsAt });
        // The cap keeps time away from the page out of the per-question totals.
        const id = openId(s), spent = Math.min(2, Math.max(0, (a.now - s.now) / 1000));
        return { ...s, now: a.now, times: { ...s.times, [id]: (s.times[id] ?? 0) + spent }, finished: a.now >= endsAt };
      }
      case "answer":
        return { ...s, answers: a.option === null ? without(s.answers, a.id) : { ...s.answers, [a.id]: a.option } };
      case "mark":
        return { ...s, marked: a.on ? { ...s.marked, [a.id]: true } : without(s.marked, a.id) };
      case "write":
        return { ...s, writing: { ...s.writing, [a.id]: { choice: a.choice, text: a.text } } };
      case "go": {
        const n = items(paper.sections[s.section]).length;
        return visit({ ...s, at: s.at.map((x, i) => (i === s.section ? (a.index + n) % n : x)) });
      }
      case "next-section":
        if (s.section === paper.sections.length - 1) return { ...s, finished: true };
        return visit({ ...s, section: s.section + 1, endsAt: a.now + paper.sections[s.section + 1].minutes * MINUTE, now: a.now });
      case "finish":
        return { ...s, finished: true };
    }
  };
}

type Status = "answered" | "missed" | "unseen" | "marked" | "both";
const LOOK: Record<Status, { cls: string; text: string }> = {
  answered: { cls: "bg-ok text-white", text: "Answered" },
  missed: { cls: "bg-no text-white", text: "Not answered" },
  unseen: { cls: "bg-white text-ink ring-[1.5px] ring-inset ring-line", text: "Not visited" },
  marked: { cls: "bg-violet text-white", text: "Marked for review" },
  both: {
    cls: "bg-violet text-white after:absolute after:-right-1 after:-bottom-1 after:size-3.5 after:rounded-full after:border-2 after:border-white after:bg-ok",
    text: "Answered and marked",
  },
};

function newSession(paper: PublicPaper, o: Pick<Session, "attemptId" | "category" | "state" | "strict">, startedAt: number): Session {
  return {
    ...o, now: startedAt, section: 0,
    endsAt: startedAt + paper.sections[0].minutes * MINUTE,
    at: paper.sections.map(() => 0),
    answers: {}, marked: {}, seen: { [items(paper.sections[0])[0].id]: true }, times: {}, writing: {},
    finished: false,
  };
}
/** A teacher may have edited the mock since this session was saved, so keep every position inside the paper. */
function fit(s: Session, paper: PublicPaper): Session {
  const section = Math.min(s.section, paper.sections.length - 1);
  return { ...s, section, at: paper.sections.map((x, i) => Math.min(s.at[i] ?? 0, items(x).length - 1)) };
}
/** Asked for on the click that starts a test, which is when browsers allow it. Phones without support carry on as before. */
const goFullScreen = () => document.documentElement.requestFullscreen?.().catch(() => {});

/** A Mockzen paper: the questions are on the page already. */
export default function ExamRunner({ paper, userId }: { paper: PublicPaper; userId: string }) {
  const key = `mockzen:session:${userId}:${paper.examId}:${paper.sectionId ?? "full"}:${paper.set}`;
  const [session, setSession] = useState<Session | null>(null);
  const saved = useStored<Session>(key);
  const [choice, setChoice] = useState({ category: "GEN" as Category, state: DEFAULT_STATE, strict: true });
  const full = paper.sectionId === null, clerk = paper.examId?.startsWith("clerk");
  if (session) return <Exam paper={paper} initial={session} storageKey={key} />;
  return (
    <Intro
      title={paper.title}
      back="/mocks"
      negative={paper.negative}
      rows={paper.sections.map((s) => ({ id: s.id, name: s.name, count: items(s).length, marks: s.marks, minutes: s.minutes }))}
      resumable={!!saved}
      onResume={() => {
        const x = readJson<Session>(key);
        if (x) setSession(fit(x, paper));
        goFullScreen();
      }}
      onStart={() => {
        goFullScreen();
        setSession(newSession(paper, { ...choice, attemptId: crypto.randomUUID() }, Date.now()));
      }}
    >
      {full && (
        <div className="mt-8 grid gap-5">
          {clerk ? (
            <label className="grid gap-1.5 font-semibold text-ink">
              State you are applying for
              <select className="field" value={choice.state} onChange={(e) => setChoice({ ...choice, state: e.target.value })}>{CLERK_STATES.map((c) => <option key={c}>{c}</option>)}</select>
            </label>
          ) : (
            <label className="grid gap-1.5 font-semibold text-ink">
              Category for your cut-off
              <select className="field" value={choice.category} onChange={(e) => setChoice({ ...choice, category: e.target.value as Category })}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
            </label>
          )}
          <label className="flex cursor-pointer items-start gap-3 rounded-xl border-[1.5px] border-line bg-white p-4">
            <input type="checkbox" checked={choice.strict} onChange={(e) => setChoice({ ...choice, strict: e.target.checked })} className="mt-0.5 size-5 shrink-0 accent-violet" />
            <span><span className="font-semibold text-ink">Real exam timing</span><br />Each section stays open until its time runs out. Turn this off to move on early.</span>
          </label>
        </div>
      )}
    </Intro>
  );
}

export interface MockInfo {
  code: string;
  title: string;
  description: string;
  teacher: string;
  negative: number;
  rows: { id: string; name: string; count: number; marks: number; minutes: number }[];
  /** An attempt is already running. */
  open: boolean;
  /** Why it cannot be started now. */
  closed: string | null;
  opensAt: string | null;
  notes: string[];
}

/** A teacher's mock: the server opens the attempt, starts its clock and only then sends the questions. */
export function TeacherExam({ info }: { info: MockInfo }) {
  const [exam, setExam] = useState<{ paper: PublicPaper; session: Session; key: string } | null>(null);
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  if (exam) return <Exam paper={exam.paper} initial={exam.session} storageKey={exam.key} />;
  const start = async () => {
    goFullScreen();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/start", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: info.code }) });
      const d = (await res.json()) as { attemptId: string; elapsed: number; strict: boolean; paper: PublicPaper; error?: string };
      if (!res.ok) throw new Error(d.error);
      const key = `mockzen:session:${d.attemptId}`, saved = readJson<Session>(key);
      const session = saved ? fit(saved, d.paper) : newSession(d.paper, { attemptId: d.attemptId, category: "GEN", state: DEFAULT_STATE, strict: d.strict }, Date.now() - d.elapsed);
      setExam({ paper: d.paper, session, key });
    } catch (e) {
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      setError(e instanceof Error && !(e instanceof TypeError) ? e.message : "The server could not be reached. Check your connection and try again.");
      setBusy(false);
    }
  };
  return (
    <Intro title={info.title} by={info.teacher} code={info.code} description={info.description} back="/mocks" negative={info.negative} rows={info.rows} notes={info.notes} resumable={info.open} busy={busy} closed={info.closed} opensAt={info.opensAt} onResume={start} onStart={info.open ? undefined : start}>
      {error && <p role="alert" className="mt-6 rounded-xl bg-no-soft p-4 font-semibold text-ink">{error}</p>}
    </Intro>
  );
}

function Exam({ paper, initial, storageKey: key }: { paper: PublicPaper; initial: Session; storageKey: string }) {
  const router = useRouter();
  const reducer = useMemo(() => makeReducer(paper), [paper]);
  const [s, send] = useReducer(reducer, initial);
  const [error, setError] = useState("");
  const [confirming, setConfirming] = useState<"section" | "submit" | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  /** The passage a phone user has folded away. */
  const [folded, setFolded] = useState("");
  const sending = useRef(false);

  useEffect(() => {
    writeJson(key, s);
  }, [s, key]);

  const tabs = useRef<HTMLOListElement>(null), current = s.section;
  useEffect(() => {
    tabs.current?.children[current]?.scrollIntoView({ inline: "center", block: "nearest" });
  }, [current]);

  const running = !s.finished;
  useEffect(() => {
    if (!running) return;
    const tick = () => send({ type: "tick", now: Date.now() });
    const t = setInterval(tick, 1000), warn = (e: BeforeUnloadEvent) => e.preventDefault();
    // Browsers slow timers in hidden tabs, so catch up on return.
    document.addEventListener("visibilitychange", tick);
    addEventListener("beforeunload", warn);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", tick);
      removeEventListener("beforeunload", warn);
    };
  }, [running]);

  const submit = useCallback(async (session: Session) => {
    if (sending.current) return;
    sending.current = true;
    setError("");
    try {
      const res = await fetch("/api/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          attemptId: session.attemptId, examId: paper.examId, sectionId: paper.sectionId, set: paper.set,
          category: session.category, state: session.state, answers: session.answers, times: session.times, writing: session.writing,
        } satisfies SubmitBody),
      });
      const d = (await res.json()) as { id: string; error?: string };
      if (!res.ok) throw new Error(d.error);
      writeJson(key, null);
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      router.replace(`/results/${d.id}`);
    } catch (e) {
      const said = e instanceof Error && !(e instanceof TypeError) && !(e instanceof SyntaxError) && e.message;
      setError(`Your answers are safe on this device. ${said || "The server could not be reached. Check your connection and submit again."}`);
      sending.current = false;
    }
  }, [key, paper, router]);

  const finished = s.finished ? s : null;
  useEffect(() => {
    if (!finished) return;
    const t = setTimeout(() => submit(finished), 0);
    return () => clearTimeout(t);
  }, [finished, submit]);

  if (s.finished)
    return (
      <main className="grid min-h-dvh place-items-center p-6 text-center">
        <div role="status" className="max-w-md">
          <h1 className="t-panel">{error ? "Not submitted yet" : "Marking your paper"}</h1>
          <p className="mt-3">{error || "Your result opens in a moment."}</p>
          {error && <button type="button" onClick={() => submit(s)} className="key mt-6">Submit again</button>}
        </div>
      </main>
    );

  const sec = paper.sections[s.section], list = items(sec), index = s.at[s.section], id = list[index].id;
  const q = sec.tasks ? undefined : sec.questions[index], task = sec.tasks?.[index];
  const last = s.section === paper.sections.length - 1, left = s.endsAt - s.now, isMarked = id in s.marked;
  const each = sec.marks / list.length, passageKey = q?.passage ? JSON.stringify(q.passage) : "", fold = !!passageKey && folded === passageKey;
  const statusOf = (x: string): Status => {
    const done = sec.tasks ? !!s.writing[x]?.text.trim() : x in s.answers;
    return x in s.marked ? (done ? "both" : "marked") : done ? "answered" : x in s.seen ? "missed" : "unseen";
  };
  const count = (k: Status) => list.filter((x) => statusOf(x.id) === k).length;
  const go = (i: number) => {
    send({ type: "go", index: i });
    setPaletteOpen(false);
  };
  const confirm = () => {
    setPaletteOpen(false);
    setConfirming(null);
    send(confirming === "submit" ? { type: "finish" } : { type: "next-section", now: Date.now() });
  };

  const palette = (
    <div className="flex h-full flex-col gap-5 p-5">
      <ul className="grid grid-cols-2 gap-x-3 gap-y-2.5 text-xs font-semibold text-ink">
        {(Object.keys(LOOK) as Status[]).map((k) => (
          <li key={k} className="flex items-center gap-2">
            <span className={`relative grid size-7 shrink-0 place-items-center rounded-md tabular-nums ${LOOK[k].cls}`}>{count(k)}</span>
            {LOOK[k].text}
          </li>
        ))}
      </ul>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <h2 className="mb-2 font-bold">{sec.name}</h2>
        <div className="grid grid-cols-5 gap-2 p-1.5">
          {list.map((x, i) => {
            const look = LOOK[statusOf(x.id)];
            return (
              <button key={x.id} type="button" onClick={() => go(i)} aria-current={i === index ? "true" : undefined} aria-label={`Question ${i + 1}, ${look.text}`} className={`relative grid h-11 place-items-center rounded-lg text-sm font-bold tabular-nums shadow-[0_2px_0_#24164f33] transition-transform hover:-translate-y-0.5 ${look.cls} ${i === index ? "outline-3 outline-offset-1 outline-amber" : ""}`}>
                {i + 1}
              </button>
            );
          })}
        </div>
      </div>
      {!last && !s.strict && <button type="button" onClick={() => setConfirming("section")} className="key key-plain">Finish this section</button>}
      <button type="button" onClick={() => setConfirming("submit")} className="key key-plain">Submit test</button>
    </div>
  );

  return (
    <main className="flex h-dvh flex-col bg-white">
      <header className="flex shrink-0 items-center gap-3 bg-ink px-4 py-2.5 text-white sm:px-6">
        <Image src="/images/mockzen_log_without_bg.png" alt="MockZen" width={30} height={28} className="rounded-md bg-white p-0.5" />
        <h1 className="hidden min-w-0 truncate font-bold text-white sm:block">{paper.title}</h1>
        <p className="ml-auto shrink-0 text-sm font-semibold text-lilac">Time left</p>
        <p role="timer" className={`rounded-lg px-3 py-1 text-xl font-extrabold tabular-nums ${left < MINUTE ? "bg-no" : "bg-white/15"}`}>{clock(left)}</p>
        <FullScreenButton />
        <button type="button" onClick={() => setPaletteOpen(true)} className="grid size-11 shrink-0 place-items-center rounded-lg bg-white/15 lg:hidden" aria-label="Open question palette">
          <svg viewBox="0 0 20 20" className="size-5" fill="currentColor" aria-hidden>
            {[2, 8, 14].flatMap((x) => [2, 8, 14].map((y) => <rect key={`${x}-${y}`} x={x} y={y} width="4" height="4" rx="1" />))}
          </svg>
        </button>
      </header>
      {paper.sections.length > 1 && (
        <ol ref={tabs} className="flex shrink-0 gap-1.5 overflow-x-auto border-b border-line px-4 py-2 text-sm font-semibold sm:px-6" aria-label="Sections">
          {paper.sections.map((x, i) => (
            <li key={x.id} aria-current={i === s.section ? "step" : undefined} className={`relative shrink-0 rounded-lg px-3 py-2 ${i === s.section ? "bg-violet text-white" : `bg-mist text-body ${i < s.section ? "line-through" : ""}`}`}>
              {x.name}
              {i !== s.section && <span className="sr-only">{i < s.section ? " (closed)" : " (not open yet)"}</span>}
            </li>
          ))}
        </ol>
      )}
      <div className="flex min-h-0 flex-1">
        <div className="flex min-w-0 flex-1 flex-col">
          <div className={`min-h-0 flex-1 overflow-y-auto ${q?.passage ? "lg:grid lg:grid-cols-2 lg:overflow-hidden" : ""}`}>
            {q?.passage && (
              <section aria-label="Passage or data" className="border-b border-line p-5 sm:p-7 lg:overflow-y-auto lg:border-r lg:border-b-0">
                <button type="button" aria-expanded={!fold} onClick={() => setFolded(fold ? "" : passageKey)} className={`min-h-11 font-semibold text-violet lg:hidden ${fold ? "-my-3" : "-mt-3 mb-1"}`}>{fold ? "Show passage or data" : "Hide passage or data"}</button>
                <div className={fold ? "hidden lg:block" : ""}><PassageView p={q.passage} /></div>
              </section>
            )}
            <section key={id} aria-label="Question" className="turn-in p-5 sm:p-7 lg:overflow-y-auto">
              <div className="flex items-baseline justify-between gap-4 text-sm font-semibold">
                <h2 className="text-lg font-extrabold">Question {index + 1} <span className="font-semibold text-body">of {list.length}</span></h2>
                <span className="tabular-nums">{task ? `${task.marks} marks` : `+${+each.toFixed(2)} / −${+(each * paper.negative).toFixed(3)}`}</span>
              </div>
              {q && (
                <fieldset className="mt-5 min-w-0">
                  <legend className="text-lg leading-relaxed font-semibold whitespace-pre-line text-ink">{q.prompt}</legend>
                  <div className="mt-6 grid gap-2.5">
                    {q.options.map((o, i) => (
                      <label key={i} className="flex min-h-12 cursor-pointer items-center gap-3.5 rounded-xl border-[1.5px] border-line px-4 py-2.5 font-medium text-ink transition-colors hover:border-violet has-checked:border-violet has-checked:bg-mist">
                        <input type="radio" name={q.id} checked={s.answers[q.id] === i} onChange={() => send({ type: "answer", id: q.id, option: i })} className="size-5 shrink-0 accent-violet" />
                        {o}
                      </label>
                    ))}
                  </div>
                </fieldset>
              )}
              {task && <Writing task={task} value={s.writing[task.id] ?? { choice: 0, text: "" }} onChange={(v) => send({ type: "write", id: task.id, ...v })} />}
            </section>
          </div>
          <footer className="grid shrink-0 grid-cols-2 gap-2.5 border-t border-line bg-mist p-3 sm:flex sm:px-6">
            <button
              type="button"
              className="key key-plain px-3 text-sm sm:text-base"
              onClick={() => {
                send({ type: "mark", id, on: !isMarked });
                if (!isMarked) go(index + 1);
              }}
            >
              {isMarked ? "Remove mark" : "Mark and next"}
            </button>
            {q && <button type="button" className="key key-plain px-3 text-sm sm:text-base" disabled={!(id in s.answers)} onClick={() => send({ type: "answer", id, option: null })}>Clear</button>}
            <button type="button" className="key key-plain px-3 text-sm sm:ml-auto sm:text-base" disabled={index === 0} onClick={() => go(index - 1)}>Previous</button>
            <button type="button" className={`key px-3 text-sm sm:px-7 sm:text-base ${q ? "" : "col-span-2"}`} onClick={() => go(index + 1)}>Save and next</button>
          </footer>
        </div>
        <aside aria-label="Question palette" className="hidden w-80 shrink-0 border-l border-line bg-mist lg:block">{palette}</aside>
      </div>

      {paletteOpen && !confirming && (
        <Modal label="Question palette" onClose={() => setPaletteOpen(false)}>
          <div className="h-[75dvh]">{palette}</div>
        </Modal>
      )}
      {confirming && (
        <Modal label={confirming === "submit" ? "Submit test" : "Finish section"} onClose={() => setConfirming(null)}>
          <div className="p-6">
            <h2 className="t-panel">{confirming === "submit" ? "Submit the whole test?" : `Finish ${sec.name}?`}</h2>
            <p className="mt-3">
              You have answered {count("answered") + count("both")} of {list.length} in this section, with {clock(left)} left.
              {confirming === "section" ? " You cannot come back to it." : last ? " You cannot change answers after this." : " Sections you have not reached will count as skipped."}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button type="button" className="key" onClick={confirm}>{confirming === "submit" ? "Submit test" : "Finish section"}</button>
              <button type="button" className="key key-plain" onClick={() => setConfirming(null)}>Keep working</button>
            </div>
          </div>
        </Modal>
      )}
    </main>
  );
}

function Writing({ task, value, onChange }: { task: WritingTask; value: { choice: number; text: string }; onChange: (v: { choice: number; text: string }) => void }) {
  const words = value.text.trim() ? value.text.trim().split(/\s+/).length : 0;
  return (
    <div className="mt-4 max-w-3xl">
      <p className="font-semibold text-ink">{task.kind}. Attempt one ({task.words}).</p>
      <div className="mt-4 grid gap-3">
        {task.prompts.map((p, i) => (
          <label key={i} className="flex cursor-pointer gap-3 rounded-xl border-[1.5px] border-line p-4 leading-relaxed whitespace-pre-line text-ink has-checked:border-violet has-checked:bg-mist">
            <input type="radio" name={task.id} checked={value.choice === i} onChange={() => onChange({ ...value, choice: i })} className="mt-1 size-5 shrink-0 accent-violet" />
            {p}
          </label>
        ))}
      </div>
      <label className="mt-5 block font-semibold text-ink">
        Your answer
        <textarea className="field mt-2 min-h-72 leading-relaxed" value={value.text} maxLength={6000} spellCheck={false} onChange={(e) => onChange({ ...value, text: e.target.value })} />
      </label>
      <p className="mt-1 text-sm tabular-nums">{words} words</p>
    </div>
  );
}

const noChange = () => () => {};
function onScreenChange(f: () => void) {
  document.addEventListener("fullscreenchange", f);
  return () => document.removeEventListener("fullscreenchange", f);
}
function FullScreenButton() {
  const supported = useSyncExternalStore(noChange, () => !!document.fullscreenEnabled, () => false);
  const on = useSyncExternalStore(onScreenChange, () => !!document.fullscreenElement, () => false);
  if (!supported) return null;
  return (
    <button type="button" onClick={() => (on ? document.exitFullscreen() : goFullScreen())} aria-label={on ? "Leave full screen" : "Full screen"} title={on ? "Leave full screen" : "Full screen"} className="grid size-11 shrink-0 place-items-center rounded-lg bg-white/15 hover:bg-white/25">
      <svg viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d={on ? "M8 3v5H3M12 3v5h5M8 17v-5H3M12 17v-5h5" : "M3 8V3h5M17 8V3h-5M3 12v5h5M17 12v5h-5"} />
      </svg>
    </button>
  );
}

interface IntroProps {
  title: string;
  by?: string;
  /** A teacher's test code, shown in 3D. */
  code?: string;
  description?: string;
  back: string;
  negative: number;
  rows: MockInfo["rows"];
  notes?: string[];
  resumable: boolean;
  busy?: boolean;
  closed?: string | null;
  opensAt?: string | null;
  onResume: () => void;
  onStart?: () => void;
  children?: React.ReactNode;
}
const FRACTIONS: Record<string, string> = { "0.25": "one fourth", "0.33": "one third", "0.5": "half", "1": "all" };

function Intro({ title, by, code, description, back, negative, rows, notes = [], resumable, busy, closed, opensAt, onResume, onStart, children }: IntroProps) {
  const minutes = rows.reduce((a, r) => a + r.minutes, 0), count = rows.reduce((a, r) => a + r.count, 0), marks = +rows.reduce((a, r) => a + r.marks, 0).toFixed(2);
  return (
    <main className="grid min-h-dvh bg-white lg:grid-cols-[1.25fr_1fr]">
      <div className="ground flex flex-col bg-violet px-[clamp(1rem,4vw,5rem)] py-8 text-white">
        <Link href={back} className="inline-block py-2 font-semibold hover:underline">Back to mock tests</Link>
        <h1 className="mt-3 t-page">{title}</h1>
        {by && <p className="mt-3 text-lg font-semibold">By {by}</p>}
        {description && <p className="mt-3 max-w-2xl leading-relaxed whitespace-pre-line">{description}</p>}
        <dl className="mt-5 flex flex-wrap gap-x-9 gap-y-4">
          {[["Questions", count], ["Marks", marks], ["Minutes", minutes]].map(([k, v]) => <div key={k}><dt className="text-sm font-semibold">{k}</dt><dd className="text-3xl leading-none font-extrabold tabular-nums">{v}</dd></div>)}
        </dl>
        <KeyStage shapes={[code ? { kind: "code", text: code } : rows.length > 1 ? { kind: "stacks", parts: rows.map((r) => r.minutes), onViolet: true } : { kind: "palette" }]} label={code ? `The test code ${code}, built from keys.` : rows.length > 1 ? "A stack of keys for each section, sized by its time." : "A question palette filling in."} className="my-3 min-h-52 flex-1" />
        <div className="overflow-x-auto rounded-2xl bg-white text-body">
          <table className="w-full text-left text-sm tabular-nums">
            <thead className="text-sm text-ink">
              <tr>{["Section", "Questions", "Marks", "Time"].map((h) => <th key={h} className="p-2.5 sm:px-4 sm:py-2.5">{h}</th>)}</tr>
            </thead>
            <tbody>
              {rows.map((s) => (
                <tr key={s.id} className="border-t border-line">
                  <td className="p-2.5 font-semibold text-ink sm:px-4 sm:py-2.5">{s.name}</td>
                  <td className="p-2.5 sm:px-4 sm:py-2.5">{s.count}</td>
                  <td className="p-2.5 sm:px-4 sm:py-2.5">{+s.marks.toFixed(2)}</td>
                  <td className="p-2.5 whitespace-nowrap sm:px-4 sm:py-2.5">{s.minutes} min</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <div className="flex flex-col justify-center px-[clamp(1rem,4vw,5rem)] py-10">
        <h2 className="t-page">Before you start</h2>
        <ul className="mt-5 grid list-disc gap-2.5 pl-5 leading-relaxed">
          <li>The test runs for {minutes} minutes and the clock cannot be paused. If the page closes, come back here to resume.</li>
          <li>{negative ? `A wrong answer costs ${FRACTIONS[negative] ?? `${negative * 100}%`} of that question's marks. A skipped question costs nothing.` : "There is no negative marking."}</li>
          {rows.length > 1 && <li>Sections open one at a time and cannot be reopened.</li>}
          <li>Your choice is saved as soon as you select it. An answer marked for review still counts.</li>
          {notes.map((n) => <li key={n}>{n}</li>)}
        </ul>
        {resumable && <p className="mt-6 rounded-xl bg-lilac p-4 font-semibold text-ink">You have this test in progress. The clock has kept running.</p>}
        {children}
        {closed && !resumable ? (
          <p className="mt-8 rounded-xl bg-mist p-4 font-semibold text-ink">{closed === "opens" && opensAt ? <>This mock opens on <LocalTime iso={opensAt} />.</> : closed}</p>
        ) : (
          <div className="mt-8 flex flex-wrap gap-3">
            {resumable && <button type="button" className="key px-6" disabled={busy} onClick={onResume}>{busy ? "Opening" : "Resume test"}</button>}
            {onStart && <button type="button" className={`key px-6 ${resumable ? "key-plain" : ""}`} disabled={busy} onClick={onStart}>{busy ? "Opening" : resumable ? "Start again" : "Start the test"}</button>}
          </div>
        )}
      </div>
    </main>
  );
}
