import type { Passage, Question } from "../types";

/** A question before it has an id. */
export type Draft = Omit<Question, "id">;

export class Rng {
  private s: number;
  constructor(seed: string) {
    let h = 2166136261;
    for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    this.s = h >>> 0;
  }
  next() {
    this.s = (this.s + 0x6d2b79f5) | 0;
    let t = Math.imul(this.s ^ (this.s >>> 15), 1 | this.s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  int(min: number, max: number) {
    return min + Math.floor(this.next() * (max - min + 1));
  }
  pick<T>(list: readonly T[]): T {
    return list[Math.floor(this.next() * list.length)];
  }
  shuffle<T>(list: readonly T[]): T[] {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) {
      const j = this.int(0, i);
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  sample<T>(list: readonly T[], n: number): T[] {
    return this.shuffle(list).slice(0, n);
  }
}

/** Correct option first in `options`; shuffled here. */
export function mcq(
  rng: Rng,
  topic: string,
  prompt: string,
  options: string[],
  solution: string,
  passage?: Passage,
): Draft {
  if (new Set(options).size !== 5) throw new Error(`Need 5 distinct options: ${prompt} ${options.join(" | ")}`);
  const shuffled = rng.shuffle(options);
  return { topic, prompt, options: shuffled, answer: shuffled.indexOf(options[0]), solution, passage };
}

/** Options keep their conventional order. */
export function fixed(
  topic: string,
  prompt: string,
  options: string[],
  answer: number,
  solution: string,
  passage?: Passage,
): Draft {
  if (new Set(options).size !== 5 || answer < 0 || answer > 4) throw new Error(`Bad fixed question: ${prompt}`);
  return { topic, prompt, options, answer, solution, passage };
}

/** Numeric options spaced by `step` around the answer, in ascending order. */
export function numeric(
  rng: Rng,
  topic: string,
  prompt: string,
  value: number,
  step: number,
  fmt: (n: number) => string,
  solution: string,
  passage?: Passage,
): Draft {
  let below = rng.int(0, 4);
  while (below > 0 && value - below * step <= 0) below--;
  const options = Array.from({ length: 5 }, (_, i) => fmt(round(value + (i - below) * step, 4)));
  return fixed(topic, prompt, options, below, solution, passage);
}

export const round = (n: number, dp = 2) => Math.round(n * 10 ** dp) / 10 ** dp;
export const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
export const ratio = (a: number, b: number) => `${a / gcd(a, b)} : ${b / gcd(a, b)}`;
export const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;
export const ordinal = (n: number) => ["zeroth", "first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth"][n];
export const NAMES = [
  "Aarav", "Bhavna", "Chetan", "Divya", "Eshan", "Farah", "Gaurav", "Harini", "Ishaan", "Jyoti",
  "Kabir", "Lata", "Mohit", "Neha", "Omkar", "Pooja", "Rohan", "Sneha", "Tarun", "Usha", "Varun", "Yamini",
];
