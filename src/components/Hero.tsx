import Link from "next/link";
import Palette3D, { type Tile } from "./Palette3D";

// A paper already in progress, so the first frame shows what the colours mean.
const TILES = Array.from({ length: 100 }, (_, i): Tile => (i >= 46 ? "unseen" : [3, 11, 19, 24, 38, 41].includes(i) ? "missed" : [7, 15, 30, 33].includes(i) ? "marked" : "answered"));
const LEGEND = [
  ["Answered", "bg-[#1fa866]"],
  ["Not answered", "bg-[#e2503d]"],
  ["Marked for review", "bg-violet"],
  ["Not visited", "bg-white ring-1 ring-inset ring-body/40"],
];

export default function Hero() {
  return (
    <section className="overflow-hidden bg-lilac">
      <div className="wrap grid items-center gap-4 pt-10 pb-8 lg:min-h-[calc(100dvh-4rem)] lg:max-h-[52rem] lg:grid-cols-[1fr_1.15fr] lg:py-6">
        <div>
          <h1 className="text-[clamp(2.4rem,5.4vw,4.4rem)] leading-[1.03] font-extrabold tracking-tight">Sit the SBI paper before the real one.</h1>
          <p className="mt-5 max-w-lg text-lg leading-relaxed">
            Full-length PO and Clerk mocks that run like exam day: the same sections, the same clock and the same negative marking. Beat last year&apos;s cut-off and an AI panel will interview you.
          </p>
          <div className="mt-8 flex flex-wrap gap-4">
            <Link href="/mocks" className="key px-7 text-lg">Choose a mock</Link>
            <Link href="/#target" className="key key-plain px-7 text-lg">Check your target</Link>
          </div>
        </div>
        <div>
          <Palette3D tiles={TILES} cols={10} simulate label="The exam's question palette in 3D: 100 numbered keys turning green, red or violet as questions are answered, skipped or marked." className="h-[21rem] sm:h-[28rem] lg:-mr-10 lg:h-[36rem]" />
          <ul className="flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm font-semibold text-ink">
            {LEGEND.map(([t, c]) => (
              <li key={t} className="flex items-center gap-2"><span className={`size-3.5 rounded ${c}`} />{t}</li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
