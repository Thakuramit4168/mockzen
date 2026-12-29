import { z } from "zod";
import { query } from "@/lib/db";
import { fail, readBody, signedIn } from "@/lib/http";
import { size } from "@/lib/mock";
import { buildPaper, gradePaper, gradeSections, publicPaper } from "@/lib/paper";
import { pack } from "@/lib/attempts";
import type { Attempt, GradeResult, MockDraft, SubmitBody } from "@/lib/types";

const Body = z.object({
  attemptId: z.uuid(),
  examId: z.string().nullable(),
  sectionId: z.string().nullable(),
  set: z.number().int(),
  category: z.enum(["GEN", "EWS", "OBC", "SC", "ST"]),
  state: z.string().max(60).optional(),
  answers: z.record(z.string(), z.number()),
  times: z.record(z.string(), z.number()),
  writing: z.record(z.string(), z.object({ choice: z.number(), text: z.string().max(6000) })),
});
/** Allowance for a slow connection before a paper counts as late. */
const GRACE = 120;

export const POST = (req: Request) =>
  signedIn(async (user) => {
    const p = Body.safeParse(await readBody(req));
    if (!p.success) return fail(400, "This submission does not match any mock test.");
    const body = p.data as SubmitBody;
    return body.examId ? own(user.id, body) : teacher(user.id, body);
  });

/** Keeps times for real questions only, as whole tenths of a second. */
const cleanTimes = (r: GradeResult, times: SubmitBody["times"]) =>
  Object.fromEntries(r.review.flatMap((q) => (Object.hasOwn(times, q.id) && times[q.id] > 0 ? [[q.id, Math.min(36_000, Math.round(times[q.id] * 10) / 10)]] : [])));

async function own(userId: string, body: SubmitBody) {
  const paper = buildPaper(body.examId!, body.sectionId, body.set);
  if (!paper) return fail(400, "This submission does not match any mock test.");
  const r = gradePaper(paper, body), { title } = publicPaper(paper);
  const writing: Attempt["writing"] = paper.sections
    .flatMap((s) => s.tasks ?? [])
    .map((task) => ({ task, choice: body.writing[task.id]?.choice === 1 ? 1 : 0, text: body.writing[task.id]?.text ?? "" }));
  // The browser picks the id, so sending the same paper twice stores it once.
  await query(
    `insert into attempts (id, user_id, exam_id, section_id, title, submitted_at, score, out_of, qualified, sections, cutoff, answers, times, writing, review)
     values ($1, $2, $3, $4, $5, now(), $6, $7, $8, $9, $10, $11, $12, $13, $14) on conflict (id) do nothing`,
    [body.attemptId, userId, body.examId, body.sectionId, title, r.score, r.outOf, r.qualified, JSON.stringify(r.sections), JSON.stringify(r.cutoff), JSON.stringify(body.answers), JSON.stringify(cleanTimes(r, body.times)), JSON.stringify(writing), pack(r.review)],
  );
  return Response.json({ id: body.attemptId });
}

async function teacher(userId: string, body: SubmitBody) {
  const [a] = await query<{ done: boolean; secs: number; draft: MockDraft | null }>(
    `select a.submitted_at is not null as done, extract(epoch from now() - a.started_at)::float8 as secs, m.draft
     from attempts a left join mocks m on m.id = a.mock_id where a.id = $1 and a.user_id = $2`,
    [body.attemptId, userId],
  );
  if (!a) return fail(404, "This attempt was not found.");
  if (a.done) return Response.json({ id: body.attemptId });
  if (!a.draft) return fail(410, "Your teacher has deleted this mock, so it can no longer be marked.");
  const d = a.draft;
  const graded = gradeSections(d.sections.map((s) => ({ id: s.id, name: s.name, marks: s.each * s.questions.length, questions: s.questions })), body.answers, d.negative);
  const value = d.passPercent === null ? 0 : +((graded.outOf * d.passPercent) / 100).toFixed(2);
  const cutoff = d.passPercent === null ? null : { value, label: `Pass mark, ${d.passPercent}%`, note: "Set by your teacher." };
  const r: GradeResult = { ...graded, cutoff, qualified: !!cutoff && graded.score >= value };
  await query(
    `update attempts set submitted_at = now(), late = $3, score = $4, out_of = $5, qualified = $6, sections = $7, cutoff = $8, answers = $9, times = $10, writing = '[]', review = $11
     where id = $1 and user_id = $2 and submitted_at is null`,
    [body.attemptId, userId, a.secs > size(d).minutes * 60 + GRACE, r.score, r.outOf, r.qualified, JSON.stringify(r.sections), JSON.stringify(r.cutoff), JSON.stringify(body.answers), JSON.stringify(cleanTimes(r, body.times)), pack(r.review)],
  );
  return Response.json({ id: body.attemptId });
}
