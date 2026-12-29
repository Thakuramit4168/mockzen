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
  id: string;
  name: string;
  minutes: number;
  marks: number;
  questions: PublicQuestion[];
  tasks?: WritingTask[];
}

export interface PublicPaper {
  /** null for a teacher's mock */
  examId: ExamId | null;
  title: string;
  /** Share of a question's marks lost for a wrong answer. */
  negative: number;
  /** null for the full mock */
  sectionId: SectionId | null;
  set: number;
  sections: PublicSection[];
}

/** Mockzen papers are identified by exam, section and set; teacher mocks by the attempt opened at the start. */
export interface SubmitBody {
  attemptId: string;
  examId: ExamId | null;
  sectionId: SectionId | null;
  set: number;
  category: Category;
  state?: string;
  /** question id to chosen option index */
  answers: Record<string, number>;
  /** Seconds spent per question id. */
  times: Record<string, number>;
  writing: Record<string, { choice: number; text: string }>;
}

export interface SectionResult {
  id: string;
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
  /** Full mocks, and teacher mocks with a pass mark. */
  cutoff: { value: number; label: string; note: string } | null;
  qualified: boolean;
  /** Empty when a teacher keeps the solutions hidden. */
  review: (Question & { sectionId: string; chosen: number | null })[];
}

export interface AttemptSummary {
  id: string;
  title: string;
  /** null for a teacher's mock */
  examId: ExamId | null;
  sectionId: SectionId | null;
  submittedAt: number;
  score: number;
  outOf: number;
  cutoff: GradeResult["cutoff"];
  qualified: boolean;
}

export interface Attempt extends AttemptSummary {
  times: Record<string, number>;
  writing: { task: WritingTask; choice: number; text: string }[];
  writingFeedback: WritingFeedback | null;
  result: GradeResult;
  /** Place among everyone who sat a teacher's mock. */
  rank: { place: number; of: number } | null;
  /** Set when a teacher is looking at a candidate's paper. */
  candidate: string | null;
}

export type Role = "candidate" | "teacher";
export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface MockSection {
  id: string;
  name: string;
  minutes: number;
  /** Marks for each question. */
  each: number;
  questions: Question[];
}
/** Everything a teacher can edit. */
export interface MockDraft {
  title: string;
  description: string;
  /** Shown to every candidate in the library, not only to those with the code. */
  listed: boolean;
  negative: number;
  passPercent: number | null;
  /** null for no limit */
  maxAttempts: number | null;
  /** ISO times */
  opensAt: string | null;
  closesAt: string | null;
  /** Sections stay open until their time runs out. */
  strict: boolean;
  /** Candidates see answers and solutions after submitting. */
  reveal: boolean;
  sections: MockSection[];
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
