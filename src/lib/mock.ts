/** Rules for teacher mocks. Safe to import from client components. */
import { z } from "zod";
import type { MockDraft, MockSection, PublicPaper, Question } from "./types";

const text = (max: number) => z.string().max(max);
const cell = z.union([text(200), z.number()]);
const Passage = z.object({
  directions: text(1000),
  text: text(12_000).optional(),
  points: z.array(text(1000)).max(30).optional(),
  table: z.object({ head: z.array(text(200)).max(12), rows: z.array(z.array(cell).max(12)).max(30) }).optional(),
  chart: z
    .union([
      z.object({ kind: z.enum(["bar", "line"]), labels: z.array(text(60)).max(8), series: z.array(z.object({ name: text(60), values: z.array(z.number()).max(8) })).length(2), unit: text(200) }),
      z.object({ kind: z.literal("pie"), slices: z.array(z.object({ label: text(60), percent: z.number() })).max(10), note: text(200) }),
    ])
    .optional(),
});
const QuestionShape = z.object({
  id: z.string().regex(/^[\w-]{1,40}$/),
  topic: text(80),
  passage: Passage.optional(),
  prompt: text(4000),
  options: z.array(text(600)).min(2).max(5),
  answer: z.number().int().min(-1).max(4),
  solution: text(4000),
});
export const DraftShape = z.object({
  title: text(120),
  description: text(1000),
  listed: z.boolean(),
  negative: z.number().min(0).max(1),
  passPercent: z.number().min(1).max(100).nullable(),
  maxAttempts: z.number().int().min(1).max(20).nullable(),
  opensAt: z.iso.datetime().nullable(),
  closesAt: z.iso.datetime().nullable(),
  strict: z.boolean(),
  reveal: z.boolean(),
  sections: z
    .array(z.object({ id: z.string().regex(/^[\w-]{1,40}$/), name: text(80), minutes: z.number().int().min(1).max(300), each: z.number().min(0.25).max(100), questions: z.array(QuestionShape).max(200) }))
    .min(1)
    .max(8),
}) satisfies z.ZodType<MockDraft>;

export const newKey = () => Math.random().toString(36).slice(2, 10);
export const blankQuestion = (): Question => ({ id: newKey(), topic: "", prompt: "", options: ["", "", "", "", ""], answer: -1, solution: "" });
export const blankSection = (name: string): MockSection => ({ id: newKey(), name, minutes: 20, each: 1, questions: [] });
export const blankDraft = (): MockDraft => ({
  title: "", description: "", listed: false, negative: 0.25, passPercent: null, maxAttempts: null,
  opensAt: null, closesAt: null, strict: false, reveal: true, sections: [blankSection("Section 1")],
});

export function questionProblem(q: Question): string | null {
  if (!q.prompt.trim()) return "the question text is empty";
  if (q.options.some((o) => !o.trim())) return "an option is empty";
  if (new Set(q.options.map((o) => o.trim())).size < q.options.length) return "two options are the same";
  if (q.answer < 0 || q.answer >= q.options.length) return "no correct answer is chosen";
  return null;
}

export interface Problem {
  text: string;
  section?: number;
  question?: number;
}
/** What must be fixed before candidates can sit the mock. */
export function problems(d: MockDraft): Problem[] {
  const out: Problem[] = [];
  if (!d.title.trim()) out.push({ text: "Give the mock a title" });
  if (d.opensAt && d.closesAt && d.closesAt <= d.opensAt) out.push({ text: "The closing time must be after the opening time" });
  const ids = d.sections.flatMap((s) => s.questions.map((q) => q.id));
  if (new Set(ids).size < ids.length) out.push({ text: "Two questions share an id. Duplicate or import them again" });
  d.sections.forEach((s, section) => {
    if (!s.name.trim()) out.push({ text: `Name section ${section + 1}`, section });
    if (!s.questions.length) out.push({ text: `Add questions to ${s.name || `section ${section + 1}`}`, section });
    s.questions.forEach((q, question) => {
      const p = questionProblem(q);
      if (p) out.push({ text: `${s.name}, question ${question + 1}: ${p}`, section, question });
    });
  });
  return out;
}

export const size = (d: Pick<MockDraft, "sections">) => ({
  questions: d.sections.reduce((a, s) => a + s.questions.length, 0),
  minutes: d.sections.reduce((a, s) => a + s.minutes, 0),
  marks: +d.sections.reduce((a, s) => a + s.questions.length * s.each, 0).toFixed(2),
});

/** The paper as candidates receive it: no answers and no solutions. */
export function publicMock(d: MockDraft): PublicPaper {
  return {
    examId: null, sectionId: null, set: 0, title: d.title, negative: d.negative,
    sections: d.sections.map((s) => ({
      id: s.id, name: s.name, minutes: s.minutes, marks: s.each * s.questions.length,
      questions: s.questions.map(({ id, topic, passage, prompt, options }) => ({ id, topic, passage, prompt, options })),
    })),
  };
}
