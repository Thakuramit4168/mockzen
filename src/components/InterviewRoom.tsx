"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { INTERVIEW_QUESTIONS } from "@/lib/interview";
import { useStored, writeJson } from "@/lib/store";
import type { AttemptSummary, ChatTurn, InterviewReport } from "@/lib/types";
import VoiceOrb, { type OrbMood } from "./VoiceOrb";

interface Profile {
  name: string;
  background: string;
  language: "English" | "Hindi" | "Hinglish";
}
interface Saved {
  profile?: Profile;
  turns: ChatTurn[];
  report?: InterviewReport;
}

const short = (a: AttemptSummary) => a.cutoff!.value - a.score;

export default function InterviewRoom({ attempt, best, report }: { attempt?: AttemptSummary; best?: AttemptSummary; report: InterviewReport | null }) {
  return attempt ? <Room key={attempt.id} a={attempt} report={report} /> : <Locked best={best} />;
}

function Locked({ best }: { best?: AttemptSummary }) {
  return (
    <section className="bg-ink text-lilac">
      <div className="wrap grid items-center gap-8 py-10 lg:min-h-[calc(100dvh-3.5rem)] lg:grid-cols-2">
        <div>
          <h1 className="t-page text-white">The interview room is locked</h1>
          <p className="mt-4 max-w-lg text-lg leading-relaxed">Score at or above the cut-off in any full mock to open it. You then sit an interview of {INTERVIEW_QUESTIONS} questions with an AI panel and get a report.</p>
          {best && <p className="mt-5 max-w-lg font-semibold text-white">Your closest attempt was {best.title}: {+short(best).toFixed(2)} marks short.</p>}
          <Link href={best ? `/test/${best.examId}` : "/mocks"} className="key key-sun mt-6 px-6">{best ? "Try that mock again" : "Choose a full mock"}</Link>
        </div>
        <VoiceOrb mood="idle" className="h-72 sm:h-96 lg:h-[min(30rem,65dvh)]" />
      </div>
    </section>
  );
}

function Room({ a, report }: { a: AttemptSummary; report: InterviewReport | null }) {
  const key = `mockzen:interview:${a.id}`;
  const saved = useStored<Saved>(key);
  const save = (s: Saved) => writeJson(key, s);
  if (saved === undefined) return <p role="status" className="wrap py-20">Loading</p>;
  // Starting again leaves an empty record here, which takes the place of the stored report.
  const done = saved?.report ?? (saved ? null : report);
  if (done) return <Report r={done} onRestart={() => save({ turns: [] })} />;
  if (!saved?.profile) return <Setup a={a} onReady={(profile) => save({ profile, turns: [] })} />;
  return <Live a={a} profile={saved.profile} turns={saved.turns} save={save} />;
}

function Setup({ a, onReady }: { a: AttemptSummary; onReady: (p: Profile) => void }) {
  const [p, setP] = useState<Profile>({ name: "", background: "", language: "English" });
  return (
    <form
      className="wrap max-w-3xl py-8"
      onSubmit={(e) => {
        e.preventDefault();
        onReady(p);
      }}
    >
      <h1 className="t-page">You cleared {a.title.split(":")[0]}. The panel is ready.</h1>
      <p className="mt-4 text-lg leading-relaxed">You will get {INTERVIEW_QUESTIONS} questions, one at a time. Tell the panel a little about yourself so they can ask real follow-ups.</p>
      <div className="mt-8 grid gap-6">
        <label className="grid gap-1.5 font-semibold text-ink">
          Name to use in the interview
          <input className="field" required maxLength={60} autoComplete="given-name" value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} />
        </label>
        <label className="grid gap-1.5 font-semibold text-ink">
          Education, work, hometown and interests
          <textarea className="field min-h-32" required maxLength={600} placeholder="B.Com from Indore, one year in a cooperative society, I play kabaddi" value={p.background} onChange={(e) => setP({ ...p, background: e.target.value })} />
        </label>
        <label className="grid gap-1.5 font-semibold text-ink">
          Language
          <select className="field" value={p.language} onChange={(e) => setP({ ...p, language: e.target.value as Profile["language"] })}>
            {["English", "Hindi", "Hinglish"].map((l) => <option key={l}>{l}</option>)}
          </select>
        </label>
      </div>
      <p className="mt-6 text-sm">What you enter here and your answers are sent to the AI service that runs the interview. If you use the microphone, your browser may send the audio to its own speech service. Leave out ID numbers and contact details.</p>
      <button className="key mt-6 px-8 text-lg">Enter the room</button>
    </form>
  );
}

/** The browser speech recogniser, which TypeScript does not ship types for. */
interface Recogniser {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start(): void;
  stop(): void;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
}
function recogniser() {
  const w = window as unknown as Record<string, (new () => Recogniser) | undefined>;
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}
const hush = () => {
  if ("speechSynthesis" in window) speechSynthesis.cancel();
};
/** A dropped connection surfaces as a TypeError with browser-specific wording. */
const reason = (e: unknown) => (e instanceof Error && !(e instanceof TypeError) ? e.message : "The connection dropped. Your answers are saved, so try again.");

function Live({ a, profile, turns, save }: { a: AttemptSummary; profile: Profile; turns: ChatTurn[]; save: (s: Saved) => void }) {
  const [draft, setDraft] = useState(""), [partial, setPartial] = useState(""), [error, setError] = useState("");
  const [busy, setBusy] = useState<"reply" | "report" | null>(null), [mood, setMood] = useState<OrbMood>("idle"), [voice, setVoice] = useState(true);
  const [canListen] = useState(() => !!recogniser());
  const mic = useRef<Recogniser | null>(null), log = useRef<HTMLDivElement>(null), voiceOn = useRef(true), gone = useRef(false), opened = useRef(false);
  const lang = profile.language === "Hindi" ? "hi-IN" : "en-IN";
  const asked = turns.filter((t) => t.role === "panel").length, answered = turns.length - asked;
  const over = asked > INTERVIEW_QUESTIONS, waiting = turns.at(-1)?.role !== "panel";

  function speak(text: string) {
    if (!voiceOn.current || !("speechSynthesis" in window)) return setMood("idle");
    hush();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang;
    u.onend = u.onerror = () => setMood("idle");
    setMood("speaking");
    speechSynthesis.speak(u);
  }
  async function post(path: string, list: ChatTurn[]) {
    const res = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ attemptId: a.id, profile, turns: list }) });
    if (res.ok) return res;
    const d = await res.json().catch(() => null);
    throw new Error(d?.code === "not_configured" ? "The AI interviewer is not switched on yet. The site owner needs to add an Anthropic API key to the server." : (d?.error ?? "The server could not complete that. Try again."));
  }
  async function ask(list: ChatTurn[]) {
    setBusy("reply");
    setError("");
    setMood("thinking");
    try {
      const reader = (await post("/api/interview", list)).body!.getReader(), decode = new TextDecoder();
      let text = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        setPartial((text += decode.decode(value, { stream: true })));
      }
      // Kept even if the candidate has left, so the question is there on return.
      save({ profile, turns: [...list, { role: "panel", text }] });
      if (!gone.current) speak(text);
    } catch (e) {
      setMood("idle");
      setError(reason(e));
    }
    setPartial("");
    setBusy(null);
  }

  const askFirst = useRef(ask);
  useEffect(() => {
    gone.current = false;
    const t = setTimeout(() => {
      if (opened.current || turns.length) return;
      opened.current = true;
      askFirst.current([]);
    }, 0);
    return () => {
      clearTimeout(t);
      gone.current = true;
      mic.current?.stop();
      hush();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the panel opens the conversation once
  }, []);
  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight });
  }, [turns.length, partial, error]);

  function answer(e: React.FormEvent) {
    e.preventDefault();
    const text = draft.trim();
    if (!text || busy) return;
    mic.current?.stop();
    hush();
    const next: ChatTurn[] = [...turns, { role: "candidate", text }];
    save({ profile, turns: next });
    setDraft("");
    ask(next);
  }
  function listen() {
    if (mic.current) return mic.current.stop();
    const R = recogniser();
    if (!R) return;
    hush();
    setError("");
    const r = new R(), before = draft.trim() ? `${draft.trim()} ` : "";
    r.lang = lang;
    r.continuous = r.interimResults = true;
    r.onresult = (e) => {
      if (mic.current === r) setDraft((before + Array.from(e.results, (x) => x[0].transcript).join("")).slice(0, 4000));
    };
    r.onerror = (e) => setError(e.error === "not-allowed" ? "Microphone access is blocked. Allow it in your browser, or type your answer." : "The microphone stopped. Try again, or type your answer.");
    r.onend = () => {
      mic.current = null;
      setMood((m) => (m === "listening" ? "idle" : m));
    };
    mic.current = r;
    setMood("listening");
    r.start();
  }
  async function finish() {
    mic.current?.stop();
    hush();
    setBusy("report");
    setError("");
    try {
      const report = (await (await post("/api/feedback", turns)).json()) as InterviewReport;
      save({ profile, turns, report });
    } catch (e) {
      setError(reason(e));
      setBusy(null);
    }
  }
  function toggleVoice(on: boolean) {
    setVoice(on);
    voiceOn.current = on;
    if (!on) {
      hush();
      setMood((m) => (m === "speaking" ? "idle" : m));
    }
  }

  const bubbles: ChatTurn[] = partial ? [...turns, { role: "panel", text: partial }] : turns;
  const status = busy === "reply" ? "Thinking" : busy === "report" ? "Writing your report" : mood === "speaking" ? "Speaking" : mood === "listening" ? "Listening to you" : over ? "Interview over" : waiting ? "Not connected" : "Waiting for your answer";
  return (
    <section className="bg-ink text-lilac">
      <div className="wrap grid grid-cols-[minmax(0,1fr)] gap-5 py-6 lg:h-[calc(100dvh-3.5rem)] lg:min-h-[36rem] lg:grid-cols-[20rem_minmax(0,1fr)] lg:py-8">
        <div className="flex items-center gap-4 lg:flex-col lg:justify-center lg:text-center">
          <VoiceOrb mood={mood} className="size-28 shrink-0 lg:h-72 lg:w-full" />
          <div>
            <h1 className="text-xl font-extrabold text-white">SBI interview panel</h1>
            <p aria-live="polite">{status}</p>
            <p className="mt-1 text-sm tabular-nums">Question {Math.max(1, Math.min(asked, INTERVIEW_QUESTIONS))} of {INTERVIEW_QUESTIONS}</p>
            <label className="mt-1 inline-flex min-h-11 cursor-pointer items-center gap-2 text-sm font-semibold text-white">
              <input type="checkbox" className="size-5 accent-violet" checked={voice} onChange={(e) => toggleVoice(e.target.checked)} />
              Read questions aloud
            </label>
          </div>
        </div>
        <div className="flex h-[70dvh] min-h-[26rem] flex-col overflow-hidden rounded-2xl bg-white text-ink lg:h-auto lg:min-h-0">
          <div ref={log} role="log" aria-label="Interview" className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-5 sm:p-7">
            {bubbles.map((t, i) => (
              <p key={i} className={`max-w-[85%] rounded-2xl p-4 leading-relaxed whitespace-pre-line ${t.role === "panel" ? "self-start rounded-tl-sm bg-mist" : "self-end rounded-tr-sm bg-violet text-white"}`}>
                <span className="sr-only">{t.role === "panel" ? "Panel: " : "You: "}</span>{t.text}
              </p>
            ))}
            {busy === "reply" && !partial && <p className="text-body">The panel is thinking</p>}
            {error && <p role="alert" className="rounded-xl bg-no-soft p-4 font-semibold">{error}</p>}
            {waiting && !busy && (error || turns.length > 0) && <button type="button" className="key self-start" onClick={() => ask(turns)}>{error ? "Try again" : "Continue interview"}</button>}
          </div>
          {over ? (
            <div className="border-t border-line p-5"><button type="button" className="key" disabled={!!busy} onClick={finish}>{busy === "report" ? "Writing your report" : "Get my report"}</button></div>
          ) : (
            <form onSubmit={answer} className="border-t border-line p-4">
              <textarea aria-label="Your answer" className="field min-h-20" maxLength={4000} placeholder="Type your answer" value={draft} disabled={waiting || !!busy} onChange={(e) => setDraft(e.target.value)} />
              <div className="mt-2.5 flex flex-wrap gap-2.5">
                <button className="key" disabled={!draft.trim() || !!busy || waiting}>Give answer</button>
                {canListen && <button type="button" className="key key-plain" disabled={!!busy || waiting} onClick={listen}>{mood === "listening" ? "Stop listening" : "Speak"}</button>}
                {answered >= 2 && <button type="button" className="key key-plain sm:ml-auto" disabled={!!busy} onClick={finish}>{busy === "report" ? "Writing your report" : "End and get report"}</button>}
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}

function Report({ r, onRestart }: { r: InterviewReport; onRestart: () => void }) {
  return (
    <div className="wrap max-w-4xl py-8">
      <h1 className="t-page">Your interview report</h1>
      <p className="mt-4 text-lg leading-relaxed">{r.verdict}</p>
      <ul className="mt-10 grid gap-6">
        {r.scores.map((s) => {
          const n = Math.max(0, Math.min(10, Math.round(s.score)));
          return (
            <li key={s.area}>
              <p className="flex justify-between text-lg font-bold text-ink"><span>{s.area}</span><span className="tabular-nums">{n} / 10</span></p>
              <div className="mt-2 grid grid-cols-10 gap-1" aria-hidden>{Array.from({ length: 10 }, (_, i) => <span key={i} className={`h-3 rounded ${i < n ? "bg-violet" : "bg-lilac/60"}`} />)}</div>
              <p className="mt-2 leading-relaxed">{s.comment}</p>
            </li>
          );
        })}
      </ul>
      <div className="mt-12 grid gap-10 md:grid-cols-2">
        {([["What you did well", r.didWell], ["What to work on", r.workOn]] as const).map(([h, points]) => (
          <section key={h}>
            <h2 className="t-panel">{h}</h2>
            <ul className="mt-4 grid list-disc gap-3 pl-5 leading-relaxed">{points.map((x) => <li key={x}>{x}</li>)}</ul>
          </section>
        ))}
      </div>
      <div className="mt-10 flex flex-wrap gap-3">
        <button type="button" className="key" onClick={onRestart}>Interview again</button>
        <Link href="/mocks" className="key key-plain">Take another mock</Link>
      </div>
    </div>
  );
}
