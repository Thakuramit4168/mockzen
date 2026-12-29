import { fail, readBody, signedIn } from "@/lib/http";
import { getExam } from "@/lib/exams";
import { newKey } from "@/lib/mock";
import { bankQuestions } from "@/lib/paper";

/** New generated questions for a teacher to add to a mock. */
export const POST = (req: Request) =>
  signedIn(async (user) => {
    if (user.role !== "teacher") return fail(403, "Only teacher accounts can use the question bank.");
    const b = (await readBody(req)) as { kind?: unknown; exam?: unknown } | null, exam = getExam(String(b?.exam));
    if (!exam || (b?.kind !== "quant" && b?.kind !== "reasoning")) return fail(400, "Choose a subject and a level.");
    return Response.json({ questions: bankQuestions(b.kind, exam.id, newKey()) });
  });
