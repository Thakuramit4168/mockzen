import Link from "next/link";
import TiltCard from "./TiltCard";

export default function InterviewTeaser() {
  return (
    <section className="wrap grid items-center gap-12 py-20 lg:grid-cols-2">
      <div>
        <h2 className="text-4xl font-extrabold tracking-tight">Clear the cut-off and the interview room opens</h2>
        <p className="mt-4 max-w-lg text-lg leading-relaxed">
          A written score gets you to the panel; it does not get you through it. Qualify in any full mock and you can sit an eight-question practice interview with an AI chairperson who has seen your section scores and follows up on what you say.
        </p>
        <ul className="mt-6 grid gap-3 font-medium text-ink">
          <li>Speak or type your answers, in English, Hindi or Hinglish.</li>
          <li>Get a report on five areas, with better ways to phrase your answers.</li>
          <li>PO candidates get judgement questions. Clerk candidates get customer service ones.</li>
        </ul>
        <Link href="/interview" className="key mt-8">See the interview room</Link>
      </div>
      <TiltCard className="rounded-3xl bg-mist p-6 sm:p-8">
        <p className="text-sm font-semibold">An example exchange</p>
        <p className="lift mt-4 mr-8 rounded-2xl rounded-tl-sm bg-ink p-5 leading-relaxed text-white [--z:50px]">Your quant score is strong, but a branch runs on people. A pensioner insists that the ATM swallowed her money. What do you do first?</p>
        <p className="lift mt-4 ml-8 rounded-2xl rounded-tr-sm bg-white p-5 leading-relaxed text-ink shadow-sm [--z:35px]">I would sit her down, note the time and the machine, and check whether the transaction was reversed.</p>
        <p className="lift mt-4 mr-8 rounded-2xl rounded-tl-sm bg-ink p-5 leading-relaxed text-white [--z:60px]">It was not reversed, and she needs the money today. Now what?</p>
      </TiltCard>
    </section>
  );
}
