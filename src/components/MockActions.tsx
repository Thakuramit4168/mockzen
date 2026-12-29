"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

const post = (url: string, method: string, body?: unknown) =>
  fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body ?? {}) })
    .then(async (r) => ({ ok: r.ok, data: await r.json() }))
    .catch(() => ({ ok: false, data: { error: "The server could not be reached. Try again." } }));

export function NewMock({ label = "Create a mock", className = "key px-7 text-lg" }: { label?: string; className?: string }) {
  const router = useRouter(), [busy, setBusy] = useState(false), [error, setError] = useState("");
  return (
    <span>
      <button
        type="button"
        className={className}
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          const r = await post("/api/mocks", "POST");
          if (r.ok) return router.push(`/teach/mocks/${r.data.id}`);
          setError(r.data.error);
          setBusy(false);
        }}
      >
        {busy ? "Creating" : label}
      </button>
      {error && <span role="alert" className="mt-3 block font-semibold text-no">{error}</span>}
    </span>
  );
}

export function CopyLink({ code, label = "Copy link", className = "key key-plain px-4 text-sm" }: { code: string; label?: string; className?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className={className}
      onClick={async () => {
        const url = `${location.origin}/mock/${code}`;
        try {
          await navigator.clipboard.writeText(url);
          setDone(true);
          setTimeout(() => setDone(false), 2000);
        } catch {
          prompt("Copy this link", url);
        }
      }}
    >
      {done ? "Copied" : label}
    </button>
  );
}

export function MockMenu({ id, title }: { id: string; title: string }) {
  const router = useRouter(), [busy, setBusy] = useState(false);
  async function run(url: string, method: string, body?: unknown) {
    setBusy(true);
    const r = await post(url, method, body);
    setBusy(false);
    if (r.ok) router.refresh();
    else alert(r.data.error);
  }
  return (
    <>
      <button type="button" className="min-h-11 px-2 font-semibold text-ink hover:underline" disabled={busy} onClick={() => run("/api/mocks", "POST", { copy: id })}>Duplicate</button>
      <button type="button" className="min-h-11 px-2 font-semibold text-no hover:underline" disabled={busy} onClick={() => confirm(`Delete "${title}" and its class results? Students keep their own past results. This cannot be undone.`) && run(`/api/mocks/${id}`, "DELETE")}>Delete</button>
    </>
  );
}
