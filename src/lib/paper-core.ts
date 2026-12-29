/** Holds answer keys. App code imports it through ./paper, which is server-only. */
import { cutoffFor, type ExamSpec, getExam, NEGATIVE, objective, setsFor } from "./exams";
import { awareness } from "./questions/awareness";
import { english } from "./questions/english";
import { type Draft, Rng, round } from "./questions/kit";
import { circlePuzzle, floorPuzzle, linePuzzle, parallelPuzzle } from "./questions/puzzles";
import * as Q from "./questions/quant";
import * as R from "./questions/reasoning";
import type { ExamId, GradeResult, PublicPaper, Question, SectionId, SubmitBody, WritingTask } from "./types";

interface Section {
  id: SectionId;
  name: string;
  minutes: number;
  marks: number;
  questions: Question[];
  tasks?: WritingTask[];
}
export interface Paper {
  exam: ExamSpec;
  sectionId: SectionId | null;
  set: number;
  sections: Section[];
}

const quant: Record<ExamId, (r: Rng) => Draft[]> = {
  "po-prelims": (r) => [...Q.diTwoSeries(r, "bar"), ...Q.quadratic(r, 3), ...Q.diPie(r), ...Q.arithmetic(r, 12), ...Q.diCaselet(r)],
  "clerk-prelims": (r) => [...Q.simplification(r, 10), ...Q.series(r, 5), ...Q.diTwoSeries(r, "table"), ...Q.quadratic(r, 5), ...Q.arithmetic(r, 10)],
  "po-mains": (r) => [...Q.diTwoSeries(r, "line"), ...Q.diCaselet(r), ...Q.diPie(r), ...Q.diTwoSeries(r, "table"), ...Q.diTwoSeries(r, "bar"), ...Q.sufficiency(r)],
  "clerk-mains": (r) => [...Q.approximation(r, 5), ...Q.series(r, 5), ...Q.diTwoSeries(r, "line"), ...Q.diPie(r), ...Q.quadratic(r, 5), ...Q.arithmetic(r, 15), ...Q.diCaselet(r), ...Q.diTwoSeries(r, "bar")],
};

const reasoning: Record<ExamId, (r: Rng) => Draft[]> = {
  "po-prelims": (r) => [...linePuzzle(r, "box"), ...R.syllogism(r, 3), ...circlePuzzle(r), ...linePuzzle(r, "month"), ...R.letterPair(r, 1), R.meaningfulWord(r), ...parallelPuzzle(r), ...linePuzzle(r, "year")],
  "clerk-prelims": (r) => [...linePuzzle(r, "row"), ...R.alphanumeric(r), ...R.inequality(r, 3), ...linePuzzle(r, "day"), ...R.syllogism(r, 3), ...circlePuzzle(r), ...R.direction(r), R.meaningfulWord(r), ...linePuzzle(r, "box")],
  "po-mains": (r) => [...floorPuzzle(r), ...R.syllogism(r, 5), ...parallelPuzzle(r), ...R.inequality(r, 5), ...circlePuzzle(r), ...linePuzzle(r, "year"), ...R.direction(r), ...linePuzzle(r, "row"), ...R.computer(r, 2)],
  "clerk-mains": (r) => [...circlePuzzle(r), ...R.syllogism(r, 5), ...linePuzzle(r, "month"), ...R.inequality(r, 5), ...floorPuzzle(r), ...R.alphanumeric(r), ...linePuzzle(r, "row"), ...R.coding(r, 2), ...R.direction(r), ...parallelPuzzle(r), ...R.computer(r, 5)],
};

const WRITING: WritingTask[] = [
  {
    id: "w1", kind: "Email writing", marks: 10, words: "about 150 words",
    prompts: [
      "You are a branch manager. Several senior citizens in your area have received calls from people pretending to be bank staff. Write an email to all customers explaining how to recognise such calls and what to do.",
      "You are a Probationary Officer. Write an email to your regional manager proposing a one-day financial literacy camp at a nearby college, stating the purpose, the plan and the support you need.",
    ],
  },
  {
    id: "w2", kind: "Situation analysis", marks: 10, words: "about 150 words",
    prompts: [
      "The core banking system goes down at 11 a.m. on a pension payment day, and about sixty people are waiting in the branch. As the officer in charge, analyse the situation and explain what you would do in the first hour and why.",
      "A colleague asks you to approve a small loan before the documents are complete because the customer is 'well known to the branch'. Analyse the risks and explain how you would respond.",
    ],
  },
  {
    id: "w3", kind: "Report or precis", marks: 10, words: "report: about 200 words; precis: one third of the passage",
    prompts: [
      "Write a report on the use of digital payments by small shops in your town, covering the benefits, the problems shopkeepers face and your recommendations.",
      "Write a precis of the following passage and give it a title.\n\nSmall businesses rarely fail because their products are poor. Far more often they fail because money that has been earned has not yet been received. A workshop that supplies a large company may wait ninety days for payment, yet its workers must be paid every week and its electricity bill every month. To bridge the gap the owner borrows, and the interest eats into a margin that was thin to begin with. Large buyers sometimes regard delayed payment as free finance, but it is not free; it is only paid for by someone else. Platforms that allow suppliers to sell their unpaid invoices to lenders have eased the difficulty for some. They work, however, only when the buyer promptly confirms that the invoice is genuine, and it is the buyer who has the least reason to hurry. Until prompt payment is treated as a duty rather than a courtesy, small suppliers will continue to act as unwilling bankers to those far larger than themselves.",
    ],
  },
];

const cache = new Map<string, Paper>();

/** Same exam, section and set always give the same paper, so the server can grade without storing it. */
export function buildPaper(examId: string, sectionId: SectionId | null, set: number): Paper | null {
  const exam = getExam(examId);
  if (!exam) return null;
  if (sectionId === null ? set !== 0 : !objective(exam).some((s) => s.id === sectionId) || !Number.isInteger(set) || set < 1 || set > setsFor(sectionId)) return null;
  const key = `${examId}:${sectionId}:${set}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const sections = exam.sections
    .filter((s) => sectionId === null || s.id === sectionId)
    .map((spec): Section => {
      const base = { id: spec.id, name: spec.name, minutes: spec.minutes, marks: spec.marks };
      if (spec.id === "descriptive") return { ...base, questions: [], tasks: WRITING };
      // English and awareness have one written set, so their seed does not depend on `set`.
      const rng = new Rng(`mockzen:${examId}:${spec.id}:${setsFor(spec.id) > 1 ? set : 0}`);
      const drafts =
        spec.id === "quant" ? quant[exam.id](rng) : spec.id === "reasoning" ? reasoning[exam.id](rng) : spec.id === "english" ? english(rng, exam.id) : awareness(rng, exam.id);
      if (drafts.length !== spec.questions) throw new Error(`${examId}/${spec.id}: built ${drafts.length}, expected ${spec.questions}`);
      return { ...base, questions: drafts.map((d, i) => ({ ...d, id: `${spec.id}-${i + 1}` })) };
    });
  const paper: Paper = { exam, sectionId, set, sections };
  cache.set(key, paper);
  return paper;
}

/** Strips answers and solutions before the paper goes to the browser. */
export function publicPaper(p: Paper): PublicPaper {
  const section = p.sectionId && p.sections[0];
  return {
    examId: p.exam.id,
    title: section ? `${p.exam.title}: ${section.name}${setsFor(section.id) > 1 ? `, Set ${p.set}` : ""}` : `${p.exam.title}: Full Mock`,
    negative: NEGATIVE,
    sectionId: p.sectionId,
    set: p.set,
    sections: p.sections.map((s) => ({
      ...s,
      questions: s.questions.map(({ id, topic, passage, prompt, options }) => ({ id, topic, passage, prompt, options })),
    })),
  };
}

/** Marks answers and keeps a copy of every question, so later edits to a mock never change a past result. */
export function gradeSections(input: { id: string; name: string; marks: number; questions: Question[] }[], answers: Record<string, number>, negative: number) {
  const review: GradeResult["review"] = [];
  const sections = input.map((s) => {
    let correct = 0, wrong = 0;
    for (const q of s.questions) {
      const a = Object.hasOwn(answers, q.id) ? answers[q.id] : null;
      const chosen = typeof a === "number" && Number.isInteger(a) && a >= 0 && a < q.options.length ? a : null;
      if (chosen === q.answer) correct++;
      else if (chosen !== null) wrong++;
      review.push({ ...q, sectionId: s.id, chosen });
    }
    const each = s.marks / s.questions.length;
    return { id: s.id, name: s.name, total: s.questions.length, correct, wrong, skipped: s.questions.length - correct - wrong, marks: s.marks, score: round(each * (correct - wrong * negative)) };
  });
  return { sections, review, score: round(sections.reduce((a, s) => a + s.score, 0)), outOf: round(sections.reduce((a, s) => a + s.marks, 0)) };
}

export function gradePaper(p: Paper, body: Pick<SubmitBody, "answers" | "category" | "state">): GradeResult {
  const graded = gradeSections(p.sections.filter((s) => s.id !== "descriptive"), body.answers, NEGATIVE);
  const cutoff = p.sectionId === null ? cutoffFor(p.exam, body.category, body.state) : null;
  return { ...graded, cutoff, qualified: !!cutoff && graded.score >= cutoff.value };
}

/** Fresh quant or reasoning questions for a teacher's mock. */
export function bankQuestions(kind: "quant" | "reasoning", exam: ExamId, seed: string): Question[] {
  const rng = new Rng(`bank:${kind}:${exam}:${seed}`);
  return (kind === "quant" ? quant : reasoning)[exam](rng).map((q, i) => ({ ...q, id: `${seed}${i + 1}` }));
}
