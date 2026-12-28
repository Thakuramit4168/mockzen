import Link from "next/link";
import { EXAMS, totals } from "@/lib/exams";
import TiltCard from "./TiltCard";

const SHADES = ["#24164f", "#5716c9", "#7f45f2", "#a883f5", "#c9b5ef"];

export default function ExamCards() {
  return (
    <section className="wrap py-20">
      <h2 className="max-w-2xl text-4xl font-extrabold tracking-tight">Four papers, built to the current pattern</h2>
      <p className="mt-3 max-w-2xl text-lg">Each bar shows how the paper divides your time. Take the full mock, or practise one section on its own clock.</p>
      <div className="mt-10 grid gap-6 md:grid-cols-2">
        {EXAMS.map((e) => {
          const t = totals(e.sections);
          return (
            <TiltCard key={e.id} className="flex flex-col rounded-2xl border border-line bg-white p-6 shadow-[0_18px_40px_-24px_#24164f66] sm:p-7">
              <h3 className="lift text-2xl font-extrabold [--z:30px]">{e.title}</h3>
              <p className="mt-1">{e.summary}</p>
              <div className="lift mt-6 flex h-12 gap-1 [--z:46px]" aria-hidden>
                {e.sections.map((s, i) => (
                  <span key={s.id} className="grid place-items-center rounded-lg text-sm font-bold text-white" style={{ flexGrow: s.minutes, flexBasis: 0, background: SHADES[i], color: i > 2 ? "#24164f" : "#fff" }}>{s.minutes}</span>
                ))}
              </div>
              <ul className="mt-4 mb-6 grid gap-1.5 text-sm">
                {e.sections.map((s, i) => (
                  <li key={s.id} className="flex items-baseline gap-2">
                    <span className="size-2.5 shrink-0 rounded-sm" style={{ background: SHADES[i] }} />
                    <span className="font-semibold text-ink">{s.name}</span>
                    <span className="ml-auto shrink-0 tabular-nums">{s.minutes} min</span>
                  </li>
                ))}
              </ul>
              <div className="lift mt-auto flex flex-wrap items-center justify-between gap-4 border-t border-line pt-5 [--z:24px]">
                <p className="text-sm font-semibold text-ink">{t.questions} questions, {t.marks} marks, {t.minutes} min</p>
                <div className="flex gap-2">
                  <Link href={`/mocks#${e.id}`} className="key key-plain px-4 text-sm">Sections</Link>
                  <Link href={`/test/${e.id}`} className="key px-4 text-sm" aria-label={`Start the ${e.title} full mock`}>Full mock</Link>
                </div>
              </div>
            </TiltCard>
          );
        })}
      </div>
    </section>
  );
}
