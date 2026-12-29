import "server-only";
import { gunzipSync, gzipSync } from "node:zlib";
import { query } from "./db";
import type { Attempt, AttemptSummary, ExamId, GradeResult, InterviewReport, MockDraft, SectionResult, User } from "./types";

// A review repeats its passages for every question, so it shrinks to a fraction of its size.
export const pack = (review: GradeResult["review"]) => gzipSync(JSON.stringify(review)).toString("base64");
const unpack = (s: string) => JSON.parse(gunzipSync(Buffer.from(s, "base64")).toString()) as GradeResult["review"];

interface Row {
  id: string; title: string; exam_id: ExamId | null; section_id: AttemptSummary["sectionId"]; submitted_at: Date;
  score: number; out_of: number; cutoff: AttemptSummary["cutoff"]; qualified: boolean;
}
const SUMMARY = "a.id, a.title, a.exam_id, a.section_id, a.submitted_at, a.score, a.out_of, a.cutoff, a.qualified";
const summary = (r: Row): AttemptSummary => ({
  id: r.id, title: r.title, examId: r.exam_id, sectionId: r.section_id, submittedAt: r.submitted_at.getTime(),
  score: r.score, outOf: r.out_of, cutoff: r.cutoff, qualified: r.qualified,
});

export const listAttempts = async (userId: string) =>
  (await query<Row>(`select ${SUMMARY} from attempts a where a.user_id = $1 and a.submitted_at is not null order by a.submitted_at desc limit 200`, [userId])).map(summary);

/** The candidate's own attempt, or one on a mock the viewer teaches. */
export async function getAttempt(id: string, viewer: User): Promise<Attempt | null> {
  const [r] = await query<Row & {
    user_id: string; mock_id: string | null; name: string; teacher_id: string | null; draft: MockDraft | null; sections: SectionResult[];
    times: Attempt["times"]; writing: Attempt["writing"]; writing_feedback: Attempt["writingFeedback"]; review: string;
  }>(
    `select ${SUMMARY}, a.user_id, a.mock_id, a.sections, a.times, a.writing, a.writing_feedback, a.review, u.name, m.teacher_id, m.draft
     from attempts a join users u on u.id = a.user_id left join mocks m on m.id = a.mock_id
     where a.id = $1 and a.submitted_at is not null and (a.user_id = $2 or m.teacher_id = $2)`,
    [id, viewer.id],
  );
  if (!r) return null;
  const teaches = r.teacher_id === viewer.id;
  let rank: Attempt["rank"] = null;
  if (r.mock_id) {
    const [x] = await query<{ above: number; total: number }>(
      `select count(*) filter (where best > $2)::int as above, count(*)::int as total from
       (select max(score) as best from attempts where mock_id = $1 and submitted_at is not null and user_id <> $3 group by user_id) t`,
      [r.mock_id, r.score, r.teacher_id],
    );
    if (r.user_id !== r.teacher_id) rank = { place: x.above + 1, of: x.total };
  }
  const hidden = r.draft && !r.draft.reveal && !teaches;
  return {
    ...summary(r), times: r.times, writing: r.writing, writingFeedback: r.writing_feedback, rank,
    candidate: r.user_id === viewer.id ? null : r.name,
    result: { sections: r.sections, score: r.score, outOf: r.out_of, cutoff: r.cutoff, qualified: r.qualified, review: hidden ? [] : unpack(r.review) },
  };
}

/** A passed Mockzen full mock is what opens the interview. Teacher mocks do not. */
const PASSED = "user_id = $1 and qualified and exam_id is not null and section_id is null and submitted_at is not null";
export const getReport = async (id: string, userId: string) =>
  (await query<{ report: InterviewReport | null }>(`select report from attempts where ${PASSED} and id = $2`, [userId, id]))[0]?.report ?? null;

export interface Standing {
  id: string; exam_id: ExamId; score: number; out_of: number; sections: SectionResult[]; writing: Attempt["writing"];
}
const AI_LIMIT = 60;
/** Finds the attempt behind an AI request and counts the call against it. */
export async function spendAi(id: unknown, userId: string, use: "interview" | "marking"): Promise<Standing | "locked" | "limit"> {
  const where = use === "interview" ? PASSED : "user_id = $1 and exam_id is not null and section_id is null and submitted_at is not null";
  const [a] = await query<Standing & { ai_calls: number }>(`update attempts set ai_calls = ai_calls + 1 where ${where} and id = $2 returning id, exam_id, score, out_of, sections, writing, ai_calls`, [userId, String(id)]);
  return !a ? "locked" : a.ai_calls > AI_LIMIT ? "limit" : a;
}
