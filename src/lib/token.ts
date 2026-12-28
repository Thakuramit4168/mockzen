import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import type { ExamId } from "./types";

/** Signed by the server after grading, so the browser cannot unlock the AI features on its own. */
export interface Grant {
  exam: ExamId;
  /** true when the score met the cut-off of a full mock */
  interview: boolean;
  score: number;
  outOf: number;
  sections: { name: string; score: number; marks: number }[];
  exp: number;
  id: string;
}

function secret() {
  const s = process.env.MOCKZEN_SECRET;
  if (s) return s;
  if (process.env.NODE_ENV === "production") return null;
  return "mockzen-local-development";
}
const sign = (data: string, key: string) => createHmac("sha256", key).update(data).digest();

export function issue(grant: Grant): string | null {
  const key = secret();
  if (!key) return null;
  const data = Buffer.from(JSON.stringify(grant)).toString("base64url");
  return `${data}.${sign(data, key).toString("base64url")}`;
}

export function verify(token: unknown): Grant | null {
  const key = secret();
  if (!key || typeof token !== "string" || token.length > 4000) return null;
  const [data, mac] = token.split(".");
  if (!data || !mac) return null;
  const given = Buffer.from(mac, "base64url"), want = sign(data, key);
  if (given.length !== want.length || !timingSafeEqual(given, want)) return null;
  const grant = JSON.parse(Buffer.from(data, "base64url").toString()) as Grant;
  return grant.exp > Date.now() ? grant : null;
}

/** Per-process cap on AI calls for one result. Use a shared store when running several instances. */
const uses = new Map<string, number>();
export function spend(grant: Grant, limit = 60) {
  const n = (uses.get(grant.id) ?? 0) + 1;
  if (uses.size > 10_000) uses.clear();
  uses.set(grant.id, n);
  return n <= limit;
}
