import "server-only";
import { randomInt } from "node:crypto";
import { query } from "./db";
import type { MockDraft } from "./types";

export interface MockRow {
  id: string; teacher_id: string; code: string; title: string; listed: boolean; published: boolean;
  opens_at: Date | null; closes_at: Date | null; draft: MockDraft; updated_at: Date;
}

// No 0, O, 1, I or L, which are easy to misread from a whiteboard.
const LETTERS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const newCode = () => Array.from({ length: 6 }, () => LETTERS[randomInt(LETTERS.length)]).join("");

export const ownMock = async (id: string, teacherId: string) => (await query<MockRow>("select * from mocks where id = $1 and teacher_id = $2", [id, teacherId]))[0] ?? null;

export const mockByCode = async (code: string) =>
  (await query<MockRow & { teacher: string }>("select m.*, u.name as teacher from mocks m join users u on u.id = m.teacher_id where m.code = $1", [code.toUpperCase()]))[0] ?? null;

/** Why this person cannot start now, or null. Teachers can always try their own mock. */
export function closedReason(m: MockRow, userId: string | undefined, used: number): string | null {
  if (m.teacher_id === userId) return m.draft.sections.every((s) => s.questions.length) ? null : "Add at least one question to every section first.";
  if (!m.published) return "Your teacher has not opened this mock yet.";
  const now = Date.now();
  if (m.opens_at && m.opens_at.getTime() > now) return "opens";
  if (m.closes_at && m.closes_at.getTime() < now) return "This mock has closed.";
  if (m.draft.maxAttempts && used >= m.draft.maxAttempts) return `You have used ${m.draft.maxAttempts === 1 ? "your only attempt" : `all ${m.draft.maxAttempts} attempts`}.`;
  return null;
}
