"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { CATEGORIES, CLERK_STATES, cutoffFor, DEFAULT_STATE, EXAMS, getExam, NEGATIVE, totals } from "@/lib/exams";
import { type Shape, STACK_COLORS } from "@/lib/key-shapes";
import type { Category } from "@/lib/types";
import KeyStage from "./KeyStage";

const CODE = "K7P2QX";
const chapter = "wrap grid grid-cols-[minmax(0,1fr)] items-center gap-5 py-10 lg:min-h-[calc(100dvh-3.5rem)] lg:grid-cols-2 lg:gap-14 lg:py-10";
const slot = "h-[min(19rem,44dvh)] lg:h-[min(34rem,68dvh)]";
const title = "text-[clamp(1.8rem,3vw,3rem)] leading-[1.08]";

/** The home page. One set of a hundred keys rebuilds itself for each part of the story. */
export default function HomeStory() {
  const slots = useRef<HTMLDivElement>(null);
  const [paper, setPaper] = useState(EXAMS[0]);
  const [post, setPost] = useState<"po-prelims" | "clerk-prelims">("po-prelims");
  const [category, setCategory] = useState<Category>("GEN");
  const [state, setState] = useState(DEFAULT_STATE);
  const [attempts, setAttempts] = useState(74);
  const [accuracy, setAccuracy] = useState(85);

  const cut = cutoffFor(getExam(post)!, category, state);
  const right = Math.round((attempts * accuracy) / 100), wrong = attempts - right;
  const score = right - wrong * NEGATIVE, pass = score >= cut.value, gap = Math.abs(score - cut.value).toFixed(2);
  const t = totals(paper.sections);
  const shapes = useMemo<Shape[]>(() => [
    { kind: "palette" },
    { kind: "stacks", parts: paper.sections.map((s) => s.minutes) },
    { kind: "wall", score, lost: right - score, cut: cut.value },
    { kind: "sphere" },
    { kind: "code", text: CODE },
  ], [paper, score, right, cut.value]);

  return (
    <div ref={slots} className="relative overflow-x-clip">
      <KeyStage shapes={shapes} slots={slots} label="One hundred numbered exam keys that rebuild themselves as you scroll: a question palette, stacks for each section, a wall of marks, a sphere, and a test code." className="pointer-events-none sticky top-0 z-10 -mb-[100dvh] h-dvh" />

      <section className="bg-violet text-white">
        <div className="wrap grid grid-cols-[minmax(0,1fr)] items-center gap-4 pt-8 pb-10 lg:min-h-[calc(100dvh-3.5rem)] lg:grid-cols-[1fr_1.05fr] lg:py-6">
          <div className="relative z-20">
            <h1 className="text-[clamp(2.4rem,4.7vw,5rem)] leading-[1.02] text-white">Sit the SBI paper before the real one.</h1>
            <p className="mt-5 max-w-lg text-lg leading-relaxed text-white/90">Full PO and Clerk mocks with the real sections, clock and negative marking. Beat last year&apos;s cut-off and an AI panel interviews you.</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/mocks" className="key key-sun px-6 text-lg">Choose a mock</Link>
              <Link href="/signup?role=teacher" className="key key-ghost px-5 text-lg">I am a teacher</Link>
            </div>
          </div>
          <div data-slot className="h-[min(20rem,46dvh)] lg:h-[74dvh]" />
        </div>
      </section>

      <section className="bg-sun text-ink">
        <div className={chapter}>
          <div data-slot className={slot} />
          <div className="relative z-20">
            <h2 className={title}>Every paper is a stack of minutes</h2>
            <p className="mt-3 max-w-lg leading-relaxed">Pick a paper and see where your time goes. Take it whole, or practise one section on its own clock.</p>
            <div role="group" aria-label="Paper" className="mt-5 grid max-w-xl gap-2 sm:grid-cols-2">
              {EXAMS.map((e) => (
                <button key={e.id} type="button" aria-pressed={paper.id === e.id} onClick={() => setPaper(e)} className="min-h-11 rounded-xl bg-white/45 px-4 text-left font-bold hover:bg-white/75 aria-pressed:bg-ink aria-pressed:text-white">{e.title}</button>
              ))}
            </div>
            <div className="mt-5 min-h-[13rem] max-w-xl">
              <p className="font-bold tabular-nums">{t.questions} questions, {t.marks} marks, {t.minutes} minutes</p>
              <ul className="mt-3 border-t-2 border-ink/20">
                {paper.sections.map((s, i) => (
                  <li key={s.id} className="flex items-center gap-3 border-b-2 border-ink/20 py-1.5 font-semibold">
                    <span aria-hidden className="size-4 shrink-0 rounded" style={{ background: STACK_COLORS[i] }} />{s.name}<span className="ml-auto shrink-0 tabular-nums">{s.minutes} min</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link href={`/test/${paper.id}`} className="key">Start {paper.title}</Link>
              <Link href={`/mocks#${paper.id}`} className="key key-ghost-dark">Section tests</Link>
            </div>
          </div>
        </div>
      </section>

      <section id="target" className="bg-ink text-lilac">
        <div className={chapter}>
          <div className="relative z-20 max-lg:order-2">
            <h2 className={`${title} text-white`}>Light up key {Math.ceil(cut.value)} and you are through</h2>
            <p className="mt-3 max-w-lg leading-relaxed">Each key is one mark. Green is your score, red is what wrong answers took back. Move the sliders until the raised key turns green.</p>
            <div className="mt-5 grid max-w-xl gap-3.5 sm:grid-cols-2">
              <label className="grid gap-1.5 font-semibold text-white">Exam
                <select className="field" value={post} onChange={(e) => setPost(e.target.value as typeof post)}><option value="po-prelims">SBI PO Prelims</option><option value="clerk-prelims">SBI Clerk Prelims</option></select>
              </label>
              {post === "po-prelims" ? (
                <label className="grid gap-1.5 font-semibold text-white">Category
                  <select className="field" value={category} onChange={(e) => setCategory(e.target.value as Category)}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
                </label>
              ) : (
                <label className="grid gap-1.5 font-semibold text-white">State (General category)
                  <select className="field" value={state} onChange={(e) => setState(e.target.value)}>{CLERK_STATES.map((c) => <option key={c}>{c}</option>)}</select>
                </label>
              )}
              <Slider label="Questions attempted" value={attempts} onChange={setAttempts} />
              <Slider label="Accuracy" value={accuracy} unit="%" onChange={setAccuracy} />
            </div>
            <div className="mt-6 flex flex-wrap items-end gap-x-7 gap-y-3" aria-live="polite">
              <p className="text-[clamp(3.5rem,6vw,5.6rem)] leading-[0.8] font-extrabold tracking-tight text-white tabular-nums">{score.toFixed(2)}</p>
              <div>
                <p className={`text-xl font-extrabold ${pass ? "text-[#4fe39b]" : "text-[#ff9a8a]"}`}>{pass ? `Clear by ${gap}` : `Short by ${gap}`}</p>
                <p className="tabular-nums">{right} right, {wrong} wrong. Cut-off {cut.value}</p>
              </div>
            </div>
            <p className="mt-5 max-w-xl text-sm">{cut.note} SBI publishes the official figures.</p>
          </div>
          <div data-slot className={`${slot} max-lg:order-1`} />
        </div>
      </section>

      <section className="bg-lilac text-ink">
        <div className={chapter}>
          <div data-slot className={slot} />
          <div className="relative z-20">
            <h2 className={title}>Clear the cut‑off and the panel calls you in</h2>
            <p className="mt-3 max-w-lg leading-relaxed">Qualify in any full mock to sit an eight-question interview with an AI chairperson who has seen your section scores and follows up on what you say.</p>
            <div className="mt-5 grid max-w-xl gap-2.5 leading-relaxed">
              <p className="mr-10 rounded-2xl rounded-tl-md bg-ink px-4 py-3 text-white">A pensioner insists the ATM swallowed her money. What do you do first?</p>
              <p className="ml-10 rounded-2xl rounded-tr-md bg-white px-4 py-3">I would sit her down, note the time and the machine, and check whether the transaction was reversed.</p>
              <p className="mr-10 rounded-2xl rounded-tl-md bg-ink px-4 py-3 text-white">It was not, and she needs the money today. Now what?</p>
            </div>
            <p className="mt-4 max-w-xl font-semibold">Speak or type, in English, Hindi or Hinglish. You get a report on five areas.</p>
            <Link href="/interview" className="key mt-5">See the interview room</Link>
          </div>
        </div>
      </section>

      <section className="bg-violet text-white">
        <div className={chapter}>
          <div className="relative z-20 max-lg:order-2">
            <h2 className={`${title} text-white`}>Teachers, put your own paper on this screen</h2>
            <p className="mt-3 max-w-lg leading-relaxed text-white/90">Your students sit it with your sections, timing and negative marking. All they need is six characters.</p>
            <dl className="mt-5 max-w-xl border-t-2 border-white/25">
              {[["Build", "Paste rows from Excel, type questions, or generate quant and reasoning sets."], ["Share", "Send a code to your class, or list the mock for everyone."], ["See", "Ranks, every student's paper, and the questions the class got wrong."]].map(([k, v]) => (
                <div key={k} className="grid gap-x-6 border-b-2 border-white/25 py-3 sm:grid-cols-[6rem_1fr]"><dt className="text-lg font-extrabold text-sun">{k}</dt><dd>{v}</dd></div>
              ))}
            </dl>
            <Link href="/signup?role=teacher" className="key key-sun mt-6">Create a teacher account</Link>
          </div>
          <div data-slot className={`${slot} max-lg:order-1`} />
        </div>
      </section>
    </div>
  );
}

function Slider({ label, value, unit = "", onChange }: { label: string; value: number; unit?: string; onChange: (n: number) => void }) {
  return (
    <label className="block font-semibold text-white">
      <span className="flex justify-between"><span>{label}</span><span className="tabular-nums">{value}{unit}</span></span>
      <input type="range" min={0} max={100} value={value} onChange={(e) => onChange(+e.target.value)} className="mt-2 h-8 w-full accent-sun" />
    </label>
  );
}
