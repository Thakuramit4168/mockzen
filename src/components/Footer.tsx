import Image from "next/image";
import Link from "next/link";
import { EXAMS } from "@/lib/exams";

export default function Footer() {
  return (
    <footer className="bg-ink text-lilac">
      <div className="wrap grid gap-10 py-8 md:grid-cols-[1.6fr_1fr_1fr]">
        <div>
          <p className="flex items-center gap-2 text-lg font-extrabold text-white">
            <Image src="/images/mockzen_log_without_bg.png" alt="" width={30} height={28} className="rounded-md bg-white p-0.5" />
            MockZen
          </p>
          <p className="mt-3 max-w-md text-sm leading-relaxed">
            Independent practice for bank exams. MockZen is not connected with the State Bank of India. Mockzen&apos;s own questions are original and follow the published pattern; they are not copied from any past paper. Teachers are responsible for the mocks they add. Always confirm the pattern and dates in the official notification.
          </p>
        </div>
        <nav aria-label="Mock tests">
          <h2 className="font-bold text-white">Mock tests</h2>
          <ul className="mt-2">
            {EXAMS.map((e) => (
              <li key={e.id}><Link href={`/mocks#${e.id}`} className="inline-block py-1 text-sm hover:text-white hover:underline">{e.title}</Link></li>
            ))}
          </ul>
        </nav>
        <nav aria-label="Your practice">
          <h2 className="font-bold text-white">Your practice</h2>
          <ul className="mt-2">
            <li><Link href="/results" className="inline-block py-1 text-sm hover:text-white hover:underline">My results</Link></li>
            <li><Link href="/teach" className="inline-block py-1 text-sm hover:text-white hover:underline">Teacher area</Link></li>
            <li><Link href="/interview" className="inline-block py-1 text-sm hover:text-white hover:underline">AI interview</Link></li>
          </ul>
        </nav>
      </div>
    </footer>
  );
}
