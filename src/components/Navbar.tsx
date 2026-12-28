"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const LINKS = [
  { href: "/mocks", label: "Mock tests" },
  { href: "/interview", label: "AI interview" },
  { href: "/results", label: "My results" },
];

export default function Navbar() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const link = (l: (typeof LINKS)[number], extra: string) => (
    <Link
      key={l.href}
      href={l.href}
      onClick={() => setOpen(false)}
      aria-current={path.startsWith(l.href) ? "page" : undefined}
      className={`rounded-lg px-3 py-2.5 font-semibold text-ink hover:bg-mist aria-[current=page]:bg-lilac ${extra}`}
    >
      {l.label}
    </Link>
  );
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white">
      <div className="wrap flex h-16 items-center justify-between">
        <Link href="/" className="flex items-center gap-2 text-xl font-extrabold text-ink" onClick={() => setOpen(false)}>
          <Image src="/images/mockzen_log_without_bg.png" alt="" width={32} height={30} />
          MockZen
        </Link>
        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          {LINKS.map((l) => link(l, ""))}
          <Link href="/test/po-prelims" className="key ml-3">Start a mock</Link>
        </nav>
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="mobile-menu" aria-label={open ? "Close menu" : "Open menu"} className="grid size-11 place-items-center rounded-lg text-ink md:hidden">
          <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
            <path d={open ? "M6 6l12 12M18 6L6 18" : "M4 7h16M4 12h16M4 17h16"} />
          </svg>
        </button>
      </div>
      {open && (
        <nav id="mobile-menu" aria-label="Main" className="wrap flex flex-col gap-1 border-t border-line py-3 md:hidden">
          {LINKS.map((l) => link(l, "text-lg"))}
          <Link href="/test/po-prelims" onClick={() => setOpen(false)} className="key mt-2 mb-2">Start a mock</Link>
        </nav>
      )}
    </header>
  );
}
