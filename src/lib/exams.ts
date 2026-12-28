import type { Category, ExamId, SectionId } from "./types";

export interface SectionSpec {
  id: SectionId;
  name: string;
  questions: number;
  marks: number;
  minutes: number;
}

export interface ExamSpec {
  id: ExamId;
  post: "SBI PO" | "SBI Clerk";
  stage: "Prelims" | "Mains";
  title: string;
  summary: string;
  sections: SectionSpec[];
}

/** Wrong answers cost one fourth of the marks the question carries. */
export const NEGATIVE = 0.25;

/**
 * Pattern of the most recent cycle. PO: 40/30/30 prelims and 170-question mains
 * with a 30-mark descriptive paper. Clerk: 30/35/35 prelims, 190-question mains.
 * Re-check against the official notification each year.
 */
export const EXAMS: ExamSpec[] = [
  {
    id: "po-prelims",
    post: "SBI PO",
    stage: "Prelims",
    title: "SBI PO Prelims",
    summary: "The qualifying round. Speed and selection matter more than coverage.",
    sections: [
      { id: "english", name: "English Language", questions: 40, marks: 40, minutes: 20 },
      { id: "quant", name: "Quantitative Aptitude", questions: 30, marks: 30, minutes: 20 },
      { id: "reasoning", name: "Reasoning Ability", questions: 30, marks: 30, minutes: 20 },
    ],
  },
  {
    id: "po-mains",
    post: "SBI PO",
    stage: "Mains",
    title: "SBI PO Mains",
    summary: "The merit round, with a 30-minute descriptive paper straight after.",
    sections: [
      { id: "reasoning", name: "Reasoning & Computer Aptitude", questions: 40, marks: 60, minutes: 50 },
      { id: "quant", name: "Data Analysis & Interpretation", questions: 30, marks: 60, minutes: 45 },
      { id: "awareness", name: "General, Economy & Banking Awareness", questions: 60, marks: 60, minutes: 45 },
      { id: "english", name: "English Language", questions: 40, marks: 20, minutes: 40 },
      { id: "descriptive", name: "Descriptive Paper", questions: 3, marks: 30, minutes: 30 },
    ],
  },
  {
    id: "clerk-prelims",
    post: "SBI Clerk",
    stage: "Prelims",
    title: "SBI Clerk Prelims",
    summary: "Junior Associate screening. Accuracy at pace, with state-wise cut-offs.",
    sections: [
      { id: "english", name: "English Language", questions: 30, marks: 30, minutes: 20 },
      { id: "quant", name: "Numerical Ability", questions: 35, marks: 35, minutes: 20 },
      { id: "reasoning", name: "Reasoning Ability", questions: 35, marks: 35, minutes: 20 },
    ],
  },
  {
    id: "clerk-mains",
    post: "SBI Clerk",
    stage: "Mains",
    title: "SBI Clerk Mains",
    summary: "The paper that decides final selection for Junior Associates.",
    sections: [
      { id: "awareness", name: "General & Financial Awareness", questions: 50, marks: 50, minutes: 35 },
      { id: "english", name: "General English", questions: 40, marks: 40, minutes: 35 },
      { id: "quant", name: "Quantitative Aptitude", questions: 50, marks: 50, minutes: 45 },
      { id: "reasoning", name: "Reasoning & Computer Aptitude", questions: 50, marks: 60, minutes: 45 },
    ],
  },
];

export const getExam = (id: string) => EXAMS.find((e) => e.id === id);

/** Quant and reasoning are built fresh per set. The written sections have one set each. */
export const setsFor = (id: SectionId) => (id === "quant" || id === "reasoning" ? 5 : 1);

export const objective = (e: ExamSpec) => e.sections.filter((s) => s.id !== "descriptive");
export const totals = (sections: SectionSpec[]) => ({
  questions: sections.filter((s) => s.id !== "descriptive").reduce((a, s) => a + s.questions, 0),
  marks: sections.reduce((a, s) => a + s.marks, 0),
  minutes: sections.reduce((a, s) => a + s.minutes, 0),
});

export const CATEGORIES: Category[] = ["GEN", "EWS", "OBC", "SC", "ST"];

/** SBI PO 2025 cut-offs as reported by coaching portals. */
const PO_2025: Record<"Prelims" | "Mains", Record<Category, number>> = {
  Prelims: { GEN: 66.75, EWS: 64.5, OBC: 65.5, SC: 59.25, ST: 51.5 },
  Mains: { GEN: 75, EWS: 75, OBC: 69.5, SC: 62.75, ST: 62.51 },
};

/** SBI Clerk 2025, General category, as reported: [prelims /100, mains /200]. */
const CLERK_2025: Record<string, [number, number]> = {
  "Andhra Pradesh": [60.75, 94.5],
  Assam: [76, 79],
  Bihar: [74, 87],
  Chhattisgarh: [72.25, 82],
  Delhi: [78.25, 90],
  Gujarat: [72.5, 83.5],
  Haryana: [76.5, 89.25],
  "Himachal Pradesh": [81.25, 88.5],
  "Jammu & Kashmir": [81.75, 90],
  Jharkhand: [75.25, 83],
  Karnataka: [61, 78.5],
  Kerala: [74, 84.75],
  "Madhya Pradesh": [81, 90],
  Maharashtra: [65.5, 82],
  Manipur: [61.75, 89.75],
  Meghalaya: [67, 76.75],
  Odisha: [75.5, 85.75],
  Punjab: [80.75, 93.5],
  Rajasthan: [77, 88.25],
  Sikkim: [77.5, 85.75],
  "Tamil Nadu": [52, 97.75],
  Telangana: [52.5, 84],
  "Uttar Pradesh": [79.5, 88.25],
  Uttarakhand: [79.5, 86.25],
  "West Bengal": [81.5, 86.75],
};
export const CLERK_STATES = Object.keys(CLERK_2025);
export const DEFAULT_STATE = "Uttar Pradesh";

export function cutoffFor(exam: ExamSpec, category: Category, state?: string) {
  if (exam.post === "SBI PO") {
    const reported = PO_2025[exam.stage][category];
    if (exam.stage === "Prelims")
      return { value: reported, label: `2025 cut-off, ${category}`, note: "Reported SBI PO 2025 prelims cut-off out of 100." };
    // Reported out of 250 (objective 200 + descriptive 50); only the objective part is auto-marked.
    return {
      value: Math.round(reported * 0.8 * 4) / 4,
      label: `2025 cut-off, ${category}, scaled`,
      note: `Reported 2025 mains cut-off was ${reported} out of 250 including the descriptive paper. It is scaled here to the 200 objective marks.`,
    };
  }
  const s = state && Object.hasOwn(CLERK_2025, state) ? state : DEFAULT_STATE;
  return {
    value: CLERK_2025[s][exam.stage === "Prelims" ? 0 : 1],
    label: `2025 cut-off, ${s}, General`,
    note: `Reported SBI Clerk 2025 ${exam.stage.toLowerCase()} cut-off for the General category in ${s}.`,
  };
}
