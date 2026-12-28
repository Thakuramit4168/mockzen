import { randomUUID } from "node:crypto";
import { CATEGORIES } from "@/lib/exams";
import { buildPaper, gradePaper } from "@/lib/paper";
import { issue } from "@/lib/token";
import type { GradeResult, SubmitBody } from "@/lib/types";

const WEEK = 7 * 24 * 3600 * 1000;

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as SubmitBody | null;
  const valid = body && typeof body.examId === "string" && body.answers && typeof body.answers === "object" && CATEGORIES.includes(body.category);
  const paper = valid ? buildPaper(body.examId, body.sectionId ?? null, body.set) : null;
  if (!body || !paper) return Response.json({ error: "This submission does not match any mock test." }, { status: 400 });

  const graded = gradePaper(paper, body);
  const result: GradeResult = {
    ...graded,
    token:
      paper.sectionId === null
        ? issue({
            exam: paper.exam.id,
            interview: graded.qualified,
            score: graded.score,
            outOf: graded.outOf,
            sections: graded.sections.map(({ name, score, marks }) => ({ name, score, marks })),
            exp: Date.now() + WEEK,
            id: randomUUID(),
          })
        : null,
  };
  return Response.json(result);
}
