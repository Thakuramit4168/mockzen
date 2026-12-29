import type { Shape } from "@/lib/key-shapes";
import KeyStage from "./KeyStage";

/** The violet top of every signed-in page. The keys appear only where they show the viewer's own data. */
export default function Band({ shape, label = "", caption, facts, children, title, above }: { shape?: Shape; label?: string; caption?: string; title: string; above?: React.ReactNode; facts?: [string, React.ReactNode][]; children?: React.ReactNode }) {
  return (
    <section className="ground bg-violet text-white">
      <div className={`wrap grid grid-cols-[minmax(0,1fr)] items-center gap-x-10 gap-y-3 ${shape ? "py-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]" : "py-6"}`}>
        <div>
          {above}
          <h1 className="t-page break-words">{title}</h1>
          {facts && (
            <dl className="mt-4 flex flex-wrap gap-x-9 gap-y-3">
              {facts.map(([k, v]) => <div key={k}><dt className="text-sm font-medium text-white/85">{k}</dt><dd className="text-2xl leading-tight font-extrabold tabular-nums">{v}</dd></div>)}
            </dl>
          )}
          {children && <div className="mt-5">{children}</div>}
        </div>
        {shape && <div className="max-sm:hidden"><KeyStage shapes={[shape]} label={label} className="h-44 lg:h-56" />{caption && <p className="text-center text-sm font-semibold">{caption}</p>}</div>}
      </div>
    </section>
  );
}
