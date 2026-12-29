"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { User } from "@/lib/types";

export default function AccountForm({ user }: { user: User }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false), [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  async function call(method: "PATCH" | "DELETE", body: unknown) {
    setBusy(true);
    setNote(null);
    const res = await fetch("/api/account", { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
    const d = await res?.json().catch(() => null);
    setBusy(false);
    if (!res?.ok) setNote({ ok: false, text: d?.error ?? "The server could not be reached. Try again." });
    return !!res?.ok;
  }
  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    if (!(await call("PATCH", Object.fromEntries(new FormData(form))))) return;
    form.querySelectorAll<HTMLInputElement>("[type=password]").forEach((i) => (i.value = ""));
    setNote({ ok: true, text: "Your changes are saved." });
    router.refresh();
  }
  // The refresh drops pages that were rendered for this account.
  function leave() {
    router.push("/");
    router.refresh();
  }
  async function remove(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (await call("DELETE", Object.fromEntries(new FormData(e.currentTarget)))) leave();
  }
  async function logout() {
    setBusy(true);
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => null);
    leave();
  }
  return (
    <div className="mt-6 grid items-start gap-5 lg:grid-cols-2">
      <form onSubmit={save} className="grid gap-5 panel">
        <h2 className="t-panel">Your details</h2>
        <label className="grid gap-1.5 font-semibold text-ink">Full name<input className="field" name="name" required minLength={2} maxLength={60} defaultValue={user.name} autoComplete="name" /></label>
        <label className="grid gap-1.5 font-semibold text-ink">Email<input className="field bg-mist" value={user.email} readOnly autoComplete="username" /></label>
        <label className="grid gap-1.5 font-semibold text-ink">New password<input className="field" name="next" type="password" minLength={8} maxLength={200} autoComplete="new-password" placeholder="Leave empty to keep your password" /></label>
        <label className="grid gap-1.5 font-semibold text-ink">Current password<input className="field" name="current" type="password" maxLength={200} autoComplete="current-password" placeholder="Needed only for a new password" /></label>
        <button className="key justify-self-start px-7" disabled={busy}>Save changes</button>
        {note && <p role="status" className={`rounded-xl p-4 font-semibold text-ink ${note.ok ? "bg-ok-soft" : "bg-no-soft"}`}>{note.text}</p>}
      </form>
      <div className="grid gap-5">
        <section className="panel">
          <h2 className="t-panel">Log out</h2>
          <p className="mt-2">Do this on shared or cyber café computers.</p>
          <button type="button" className="key key-plain mt-5" disabled={busy} onClick={logout}>Log out</button>
        </section>
        <details className="panel">
          <summary className="text-lg font-bold text-ink">Delete my account</summary>
          <p className="mt-3">{user.role === "teacher" ? "This removes your account and every mock you have made. Students keep their own past results." : "This removes your account and all your results."} It cannot be undone.</p>
          <form onSubmit={remove} className="mt-4 grid gap-4">
            <label className="grid gap-1.5 font-semibold text-ink">Current password<input className="field" name="current" type="password" required maxLength={200} autoComplete="current-password" /></label>
            <button className="key justify-self-start bg-no shadow-[0_4px_0_#8f2114] hover:bg-no" disabled={busy}>Delete account</button>
          </form>
        </details>
      </div>
    </div>
  );
}
