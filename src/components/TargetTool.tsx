"use client";

import Link from "next/link";
import { useState } from "react";
import { CATEGORIES, CLERK_STATES, cutoffFor, DEFAULT_STATE, getExam, NEGATIVE } from "@/lib/exams";
import type { Category } from "@/lib/types";

export default function TargetTool() {
  const [post, setPost] = useState<"po-prelims" | "clerk-prelims">("po-prelims");
  const [category, setCategory] = useState<Category>("GEN");
  const [state, setState] = useState(DEFAULT_STATE);
  const [attempts, setAttempts] = useState(74);
  const [accuracy, setAccuracy] = useState(85);
  const cut = cutoffFor(getExam(post)!, category, state);
  const right = Math.round((attempts * accuracy) / 100), wrong = attempts - right;
  const score = right - wrong * NEGATIVE, pass = score >= cut.value, gap = Math.abs(score - cut.value).toFixed(2);

  return (
    <section id="target" className="bg-ink text-lilac">
      <div className="wrap grid gap-12 py-20 lg:grid-cols-2">
        <div>
          <h2 className="text-4xl font-extrabold tracking-tight text-white">How many do you need to attempt?</h2>
          <p className="mt-3 max-w-lg text-lg">Every wrong answer takes back a quarter mark, so speed without accuracy costs you. Move the sliders to see what would have cleared the 2025 prelims.</p>
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            <label className="grid gap-1.5 text-sm font-semibold text-white">Exam
              <select className="field" value={post} onChange={(e) => setPost(e.target.value as typeof post)}>
                <option value="po-prelims">SBI PO Prelims</option>
                <option value="clerk-prelims">SBI Clerk Prelims</option>
              </select>
            </label>
            {post === "po-prelims" ? (
              <label className="grid gap-1.5 text-sm font-semibold text-white">Category
                <select className="field" value={category} onChange={(e) => setCategory(e.target.value as Category)}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
              </label>
            ) : (
              <label className="grid gap-1.5 text-sm font-semibold text-white">State (General category)
                <select className="field" value={state} onChange={(e) => setState(e.target.value)}>{CLERK_STATES.map((c) => <option key={c}>{c}</option>)}</select>
              </label>
            )}
          </div>
          <Slider label="Questions attempted" value={attempts} max={100} onChange={setAttempts} />
          <Slider label="Accuracy" value={accuracy} max={100} unit="%" onChange={setAccuracy} />
        </div>
        <div className="flex flex-col justify-center">
          <p className="text-[clamp(4.5rem,12vw,8rem)] leading-none font-extrabold tracking-tighter text-white tabular-nums" aria-live="polite">{score.toFixed(2)}</p>
          <p className="mt-2 text-lg">{right} right, {wrong} wrong, out of 100</p>
          <div className="relative mt-14 h-4 rounded-full bg-white/15">
            <div className="h-full rounded-full transition-[width] duration-300" style={{ width: `${Math.max(0, score)}%`, background: pass ? "#35c983" : "#ff8a78" }} />
            <div className="absolute -top-2 h-8 w-1 -translate-x-1/2 rounded bg-white" style={{ left: `${cut.value}%` }}>
              <span className="absolute bottom-full left-1/2 mb-1 -translate-x-1/2 text-sm font-bold whitespace-nowrap text-white">Cut-off {cut.value}</span>
            </div>
          </div>
          <p className="mt-6 text-xl font-bold text-white">{pass ? `You would clear it by ${gap} marks.` : `You would miss it by ${gap} marks.`}</p>
          <p className="mt-2 text-sm">{cut.note} SBI publishes the official figures.</p>
          <Link href={`/test/${post}`} className="key mt-6 self-start">Test it on a full mock</Link>
        </div>
      </div>
    </section>
  );
}

function Slider({ label, value, max, unit = "", onChange }: { label: string; value: number; max: number; unit?: string; onChange: (n: number) => void }) {
  return (
    <label className="mt-7 block font-semibold text-white">
      <span className="flex justify-between"><span>{label}</span><span className="tabular-nums">{value}{unit}</span></span>
      <input type="range" min={0} max={max} value={value} onChange={(e) => onChange(+e.target.value)} className="mt-3 h-6 w-full accent-[#a883f5]" />
    </label>
  );
}
