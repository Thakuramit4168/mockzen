/** Shared types. Safe to import from client components. */

export type ExamId = "po-prelims" | "po-mains" | "clerk-prelims" | "clerk-mains";
export type SectionId = "english" | "quant" | "reasoning" | "awareness" | "descriptive";
export type Category = "GEN" | "EWS" | "OBC" | "SC" | "ST";

export interface TableData {
  head: string[];
  rows: (string | number)[][];
}

export type ChartData =
  | { kind: "bar" | "line"; labels: string[]; series: { name: string; values: number[] }[]; unit: string }
  | { kind: "pie"; slices: { label: string; percent: number }[]; note: string };

/** Shared directions, passage or data that several questions refer to. */
export interface Passage {
  directions: string;
  text?: string;
  points?: string[];
  table?: TableData;
  chart?: ChartData;
}

/** What the browser receives during a test: no answer, no solution. */
export interface PublicQuestion {
  id: string;
  topic: string;
  passage?: Passage;
  prompt: string;
  options: string[];
}

export interface Question extends PublicQuestion {
  answer: number;
  solution: string;
}

export interface WritingTask {
  id: string;
  kind: string;
  marks: number;
  words: string;
  /** The candidate attempts one of these. */
  prompts: string[];
}

export interface PublicSection {
  id: SectionId;
  name: string;
  minutes: number;
  marks: number;
  questions: PublicQuestion[];
  tasks?: WritingTask[];
}

export interface PublicPaper {
  examId: ExamId;
  title: string;
  /** null for the full mock */
  sectionId: SectionId | null;
  set: number;
  sections: PublicSection[];
}

export interface SubmitBody {
  examId: ExamId;
  sectionId: SectionId | null;
  set: number;
  category: Category;
  state?: string;
  /** question id to chosen option index */
  answers: Record<string, number>;
}

export interface SectionResult {
  id: SectionId;
  name: string;
  total: number;
  correct: number;
  wrong: number;
  skipped: number;
  marks: number;
  score: number;
}

export interface GradeResult {
  sections: SectionResult[];
  score: number;
  outOf: number;
  /** Only for full mocks. */
  cutoff: { value: number; label: string; note: string } | null;
  qualified: boolean;
  /** Signed proof of the result, checked by the AI routes. */
  token: string | null;
  review: (Question & { sectionId: SectionId; chosen: number | null })[];
}

export interface StoredAttempt {
  id: string;
  title: string;
  examId: ExamId;
  sectionId: SectionId | null;
  set: number;
  submittedAt: number;
  /** Seconds spent per question id. */
  times: Record<string, number>;
  writing: { task: WritingTask; choice: number; text: string }[];
  result: GradeResult;
}

export interface WritingFeedback {
  tasks: { kind: string; marks: number; outOf: number; strengths: string; improve: string }[];
  overall: string;
}

export interface InterviewReport {
  scores: { area: string; score: number; comment: string }[];
  verdict: string;
  didWell: string[];
  workOn: string[];
}

export interface ChatTurn {
  role: "candidate" | "panel";
  text: string;
}
