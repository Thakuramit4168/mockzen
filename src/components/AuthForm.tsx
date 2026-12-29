"use client";

import Link from "next/link";
import { useState } from "react";
import type { Role } from "@/lib/types";
import KeyStage from "./KeyStage";

const ROLES: [Role, string, string][] = [
  ["candidate", "Candidate", "Sit mocks, track scores and practise the interview"],
  ["teacher", "Teacher", "Set your own mocks and see how students do"],
];

/** Only paths on this site, so a crafted link cannot send someone elsewhere after logging in. */
const safe = (next?: string) => (next && /^\/(?![/\\])/.test(next) ? next : null);

export default function AuthForm({ mode, next, startRole = "candidate" }: { mode: "login" | "signup"; next?: string; startRole?: Role }) {
  const [role, setRole] = useState<Role>(startRole);
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  const signup = mode === "signup", other = `${signup ? "/login" : "/signup"}${next ? `?next=${encodeURIComponent(next)}` : ""}`;
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const form = Object.fromEntries(new FormData(e.currentTarget));
    try {
      const res = await fetch(`/api/auth/${mode}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...form, role }) });
      const d = await res.json();
      // A full load, so nothing rendered for the previous visitor stays in memory.
      if (res.ok) return location.assign(safe(next) ?? d.home);
      setError(d.error);
    } catch {
      setError("The server could not be reached. Check your connection and try again.");
    }
    setBusy(false);
  }
  return (
    <div className="grid lg:min-h-[calc(100dvh-3.5rem)] lg:grid-cols-[1.2fr_1fr]">
      <div className="hidden flex-col justify-center bg-violet lg:flex">
        <KeyStage shapes={[{ kind: signup ? "sphere" : "palette" }]} label="One hundred numbered exam keys in 3D." className="h-[min(48rem,82dvh)]" />
      </div>
      <div className="flex flex-col justify-center px-[clamp(1rem,5vw,6rem)] py-8">
        <h1 className="t-page">{signup ? "Create your account" : "Welcome back"}</h1>
        <p className="mt-2">{signup ? "Already have one?" : "New here?"} <Link href={other} className="font-semibold text-violet hover:underline">{signup ? "Log in" : "Create an account"}</Link></p>
        <form onSubmit={submit} className="mt-6 grid max-w-xl gap-4">
          {signup && (
            <fieldset>
              <legend className="font-semibold text-ink">I am a</legend>
              <div className="mt-2 grid gap-3 sm:grid-cols-2">
                {ROLES.map(([r, name, what]) => (
                  <label key={r} className="flex cursor-pointer gap-3 rounded-xl border-[1.5px] border-line p-4 has-checked:border-violet has-checked:bg-mist">
                    <input type="radio" name="role" value={r} checked={role === r} onChange={() => setRole(r)} className="mt-1 size-5 shrink-0 accent-violet" />
                    <span><span className="font-bold text-ink">{name}</span><br /><span className="text-sm">{what}</span></span>
                  </label>
                ))}
              </div>
            </fieldset>
          )}
          {signup && <label className="grid gap-1.5 font-semibold text-ink">Full name<input className="field" name="name" required minLength={2} maxLength={60} autoComplete="name" /></label>}
          <label className="grid gap-1.5 font-semibold text-ink">Email<input className="field" name="email" type="email" required maxLength={200} autoComplete="email" /></label>
          <label className="grid gap-1.5 font-semibold text-ink">
            Password
            <input className="field" name="password" type="password" required minLength={signup ? 8 : undefined} maxLength={200} autoComplete={signup ? "new-password" : "current-password"} aria-describedby={signup ? "password-hint" : undefined} />
            {signup && <span id="password-hint" className="text-sm font-medium text-body">At least 8 characters. Keep it safe: there is no email reset yet.</span>}
          </label>
          {error && <p role="alert" className="rounded-xl bg-no-soft p-4 font-semibold text-ink">{error}</p>}
          <button className="key" disabled={busy}>{busy ? "One moment" : signup ? "Create account" : "Log in"}</button>
        </form>
      </div>
    </div>
  );
}
