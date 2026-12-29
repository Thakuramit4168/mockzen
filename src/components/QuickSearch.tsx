"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { EXAMS, objective, setsFor } from "@/lib/exams";

const PAPERS = EXAMS.flatMap((e) => [
  [`/test/${e.id}`, `${e.title}: full mock`],
  ...objective(e).map((s) => [`/test/${e.id}?section=${s.id}&set=1`, `${e.title}: ${s.name}${setsFor(s.id) > 1 ? ", set 1" : ""}`]),
]);

/** Jump to any page or paper from the keyboard. A six-character test code works too. */
export default function QuickSearch({ pages }: { pages: string[][] }) {
  const box = useRef<HTMLDialogElement>(null), router = useRouter();
  const [text, setText] = useState(""), [at, setAt] = useState(0);
  const show = () => {
    setText("");
    setAt(0);
    box.current?.showModal();
  };
  useEffect(() => {
    const press = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (box.current?.open) box.current.close();
        else show();
      }
    };
    addEventListener("keydown", press);
    return () => removeEventListener("keydown", press);
  }, []);
  const words = text.toLowerCase().split(/\s+/).filter(Boolean), code = text.trim().toUpperCase();
  const found = [
    ...(/^[A-HJKMNP-Z2-9]{6}$/.test(code) ? [[`/mock/${code}`, `Open the mock with code ${code}`]] : []),
    ...[...pages, ...PAPERS].filter(([, label]) => words.every((w) => label.toLowerCase().includes(w))),
  ].slice(0, 9);
  const go = (href: string) => {
    box.current?.close();
    router.push(href);
  };
  return (
    <>
      <button type="button" onClick={show} className="flex min-h-10 items-center gap-2 rounded-full bg-white/15 px-3 font-medium hover:bg-white/25 lg:min-w-52" aria-label="Search papers and pages">
        <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><circle cx="7" cy="7" r="4.5" /><path d="m10.5 10.5 3.5 3.5" /></svg>
        <span className="hidden lg:inline">Search</span><kbd className="ml-auto hidden font-sans text-sm text-white/85 lg:inline">Ctrl K</kbd>
      </button>
      <dialog ref={box} aria-label="Search papers and pages" onClick={(e) => e.target === box.current && box.current.close()} className="mx-auto mt-[12dvh] w-[min(36rem,calc(100vw-2rem))] overflow-hidden rounded-2xl bg-white text-ink shadow-2xl backdrop:bg-ink/50">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (found[at]) go(found[at][0]);
          }}
        >
          <input
            role="combobox" aria-expanded aria-controls="search-results" aria-activedescendant={found.length ? `search-${at}` : undefined} aria-label="Search" autoFocus autoComplete="off" value={text}
            onChange={(e) => {
              setText(e.target.value);
              setAt(0);
            }}
            onKeyDown={(e) => {
              const step = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
              if (!step || !found.length) return;
              e.preventDefault();
              setAt((at + step + found.length) % found.length);
            }}
            placeholder="Search a paper, a page or a test code" className="w-full border-b border-line px-5 py-4 text-lg font-medium outline-none"
          />
        </form>
        <ul id="search-results" role="listbox" aria-label="Results" className="max-h-[50dvh] overflow-y-auto p-2">
          {found.map(([href, label], i) => (
            <li key={href} id={`search-${i}`} role="option" aria-selected={i === at} onPointerMove={() => setAt(i)} onClick={() => go(href)} className="cursor-pointer rounded-lg px-3 py-2.5 font-semibold aria-selected:bg-violet aria-selected:text-white">{label}</li>
          ))}
          {!found.length && <li className="px-3 py-4 text-body">Nothing matches. Try &quot;quant&quot; or a six-character code.</li>}
        </ul>
      </dialog>
    </>
  );
}
