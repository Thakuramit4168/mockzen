"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

/** Opens a teacher's mock from its six-character code. One real input sits over six drawn keys. */
export default function JoinCode() {
  const router = useRouter(), [code, setCode] = useState("");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        router.push(`/mock/${code}`);
      }}
    >
      <label htmlFor="join-code" className="font-semibold">Test code from your teacher</label>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <div className="group relative grid w-full max-w-72 grid-cols-6 gap-1.5">
          {Array.from({ length: 6 }, (_, i) => (
            <span key={i} aria-hidden className={`grid aspect-square place-items-center rounded-lg text-xl font-extrabold transition-transform duration-150 ${code[i] ? "-translate-y-0.5 bg-sun text-ink shadow-[0_3px_0_#b86f00]" : "bg-white text-body/40 shadow-[0_3px_0_#b9a3ee]"} ${i === Math.min(5, code.length) ? "group-focus-within:outline-3 group-focus-within:outline-offset-2 group-focus-within:outline-sun" : ""}`}>{code[i] ?? ""}</span>
          ))}
          <input id="join-code" className="absolute inset-0 cursor-text opacity-0" value={code} onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6))} required minLength={6} autoComplete="off" autoCapitalize="characters" spellCheck={false} />
        </div>
        <button className="key key-sun">Open mock</button>
      </div>
    </form>
  );
}
