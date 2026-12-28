import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import type { ChatTurn } from "./types";
import type { Grant } from "./token";

export const MODEL = "claude-opus-5-6";
/** If the model declines a request, the API retries it on a fallback model in the same call. */
export const FALLBACK = { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" } satisfies {
  betas: Anthropic.Beta.AnthropicBeta[];
  fallbacks: "default";
};

let client: Anthropic | undefined;
export const ai = () => (client ??= new Anthropic());

/** Maps SDK failures to something a candidate can act on. */
export function aiError(e: unknown): Response {
  const say = (status: number, code: string, error: string) => Response.json({ code, error }, { status });
  if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError)
    return say(503, "not_configured", "The AI service rejected this server's credentials.");
  if (e instanceof Anthropic.RateLimitError) return say(429, "busy", "The AI service is busy. Wait a minute and try again.");
  if (e instanceof Anthropic.APIConnectionError) return say(502, "offline", "The AI service could not be reached. Try again.");
  if (e instanceof Anthropic.APIError) {
    console.error("AI request failed", e.status, e.message);
    return say(502, "failed", "The AI service could not complete this request. Try again.");
  }
  if (e instanceof Anthropic.AnthropicError && /auth|api ?key|credential/i.test(e.message))
    return say(503, "not_configured", "No AI credentials are set on this server.");
  console.error("AI request failed", e);
  return say(500, "failed", "Something went wrong with the AI request. Try again.");
}

export const LANGUAGES = ["English", "Hindi", "Hinglish"] as const;
export interface Profile {
  name: string;
  background: string;
  language: (typeof LANGUAGES)[number];
}

export function readProfile(p: unknown): Profile | null {
  if (!p || typeof p !== "object") return null;
  const { name, background, language } = p as Record<string, unknown>;
  if (typeof name !== "string" || typeof background !== "string") return null;
  const lang = LANGUAGES.find((l) => l === language);
  return lang ? { name: name.trim().slice(0, 60), background: background.trim().slice(0, 600), language: lang } : null;
}

export const MAX_TURNS = 24;
export function readTurns(t: unknown): ChatTurn[] | null {
  if (!Array.isArray(t) || t.length > MAX_TURNS) return null;
  const ok = t.every((x) => x && (x.role === "candidate" || x.role === "panel") && typeof x.text === "string" && x.text.trim() && x.text.length <= 4000);
  return ok ? (t as ChatTurn[]) : null;
}

export function candidateNote(profile: Profile, grant: Grant) {
  const post = grant.exam.startsWith("po") ? "Probationary Officer" : "Junior Associate (Clerk)";
  return `Post: SBI ${post}
Name: ${profile.name || "not given"}
Background, in the candidate's words: ${profile.background || "not given"}
Mock written exam: ${grant.score} out of ${grant.outOf}. ${grant.sections.map((s) => `${s.name}: ${s.score}/${s.marks}`).join("; ")}
Interview language: ${profile.language}${profile.language === "Hinglish" ? " (natural Hindi-English mix in Roman script)" : profile.language === "Hindi" ? " (Devanagari script, common English banking terms are fine)" : ""}`;
}
