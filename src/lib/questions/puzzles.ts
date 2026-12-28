import type { Passage } from "../types";
import { type Draft, fixed, mcq, NAMES, ordinal, type Rng } from "./kit";

/**
 * Puzzles are built backwards: pick a hidden arrangement, list true clues about it,
 * then keep adding clues until exactly one arrangement survives. Each puzzle is
 * therefore guaranteed to have one and only one solution.
 */
type Pos = Int8Array;
interface Clue {
  text: string;
  /** fixes someone's exact place */
  absolute?: boolean;
  test: (p: Pos) => boolean;
}

const cache = new Map<string, Pos[]>();
function permutations(n: number): Pos[] {
  const key = `p${n}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const out: Pos[] = [];
  const cur = new Int8Array(n), used = new Array(n).fill(false);
  const walk = (i: number) => {
    if (i === n) return void out.push(cur.slice());
    for (let v = 0; v < n; v++) {
      if (used[v]) continue;
      used[v] = true;
      cur[i] = v;
      walk(i + 1);
      used[v] = false;
    }
  };
  walk(0);
  cache.set(key, out);
  return out;
}
/** Two independent groups of n, each filling places 0..n-1. */
function pairs(n: number): Pos[] {
  const key = `x${n}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const one = permutations(n), out: Pos[] = [];
  for (const a of one) for (const b of one) {
    const p = new Int8Array(2 * n);
    p.set(a);
    p.set(b, n);
    out.push(p);
  }
  cache.set(key, out);
  return out;
}
/** Eight seats round a table; person 0 is pinned because only relative places matter. */
const circle = () => {
  const hit = cache.get("c8");
  if (hit) return hit;
  const out = permutations(7).map((q) => {
    const p = new Int8Array(8);
    q.forEach((v, i) => (p[i + 1] = v + 1));
    return p;
  });
  cache.set("c8", out);
  return out;
};

function chooseClues(rng: Rng, space: Pos[], candidates: Clue[], maxAbsolute: number): Clue[] {
  let alive = space, absolutes = 0;
  const picked: Clue[] = [];
  for (const allowed of [maxAbsolute, 9]) {
    for (const c of rng.shuffle(candidates)) {
      if (alive.length === 1) break;
      if (c.absolute && absolutes >= allowed) continue;
      const next = alive.filter(c.test);
      if (next.length === alive.length) continue;
      alive = next;
      picked.push(c);
      if (c.absolute) absolutes++;
    }
    if (alive.length === 1) break;
  }
  if (alive.length !== 1) throw new Error("Puzzle has no unique solution");
  // Drop anything redundant so every clue is needed.
  for (const c of [...picked]) {
    const rest = picked.filter((x) => x !== c);
    let n = 0;
    for (const p of space) if (rest.every((x) => x.test(p)) && ++n > 1) break;
    if (n === 1) picked.splice(picked.indexOf(c), 1);
  }
  return rng.shuffle(picked);
}

const COUNT = ["None", "One", "Two", "Three", "More than three"];
const words = ["no", "one", "two", "three", "four", "five", "six"];
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

/** "Which statement is true?" built from clue-shaped sentences, checked against the solution. */
function truth(rng: Rng, topic: string, sol: Pos, given: Clue[], statement: () => Clue, passage: Passage): Draft {
  const seen = new Set(given.map((c) => c.text));
  let good: Clue | undefined;
  const bad: Clue[] = [];
  while (!good || bad.length < 4) {
    const c = statement();
    if (seen.has(c.text)) continue;
    if (c.test(sol)) good ??= c;
    else if (bad.length < 4) bad.push(c);
    else continue;
    seen.add(c.text);
  }
  return mcq(rng, topic, "Which of the following statements is true as per the final arrangement?", [good.text, ...bad.map((c) => c.text)], "Check each statement against the final arrangement; only this one holds.", passage);
}

/* ---------- One group on a line: row, boxes, days, months, years ---------- */

interface Line {
  topic: string;
  intro: (names: string[]) => string;
  n: number;
  /** label of each place, for direct questions */
  place: (i: number) => string;
  labels?: string[];
  after: (b: string, a: string, k: number) => string;
  before: (b: string, a: string, k: number) => string;
  between: (a: string, b: string, k: number) => string;
  who: (place: string) => string;
  ends: (a: string) => string;
  at: (a: string, place: string) => string;
  relAfter: (a: string, k: number) => string;
  relBefore: (a: string, k: number) => string;
  show: (list: string[]) => string;
}

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const gap = (k: number, unit: string, last: string) => `${k === 1 ? "immediately" : `${words[k]} ${unit}s`} ${last}`;

const LINES: Record<"row" | "box" | "day" | "month" | "year", Line> = {
  row: {
    topic: "Linear seating", n: 8,
    intro: (x) => `Eight persons, ${x.join(", ")}, sit in a straight row facing north, not necessarily in the same order.`,
    place: (i) => (i < 4 ? `${ordinal(i + 1)} from the left end` : `${ordinal(8 - i)} from the right end`),
    after: (b, a, k) => `${b} sits ${k === 1 ? "to the immediate right" : `${ordinal(k)} to the right`} of ${a}.`,
    before: (b, a, k) => `${b} sits ${k === 1 ? "to the immediate left" : `${ordinal(k)} to the left`} of ${a}.`,
    between: (a, b, k) => `${cap(words[k])} person${k === 1 ? " sits" : "s sit"} between ${a} and ${b}.`,
    who: (p) => `Who sits ${p}?`,
    ends: (a) => `${a} sits at one of the extreme ends of the row.`,
    at: (a, p) => `${a} sits ${p}.`,
    relAfter: (a, k) => `Who sits ${k === 1 ? "to the immediate right" : `${ordinal(k)} to the right`} of ${a}?`,
    relBefore: (a, k) => `Who sits ${k === 1 ? "to the immediate left" : `${ordinal(k)} to the left`} of ${a}?`,
    show: (l) => `Left to right: ${l.join(", ")}`,
  },
  box: {
    topic: "Box puzzle", n: 8,
    intro: (x) => `Eight boxes labelled ${x.join(", ")} are stacked one above another, not necessarily in the same order. The lowest box is at position 1 and the topmost at position 8.`,
    place: (i) => `at position ${i + 1}`,
    after: (b, a, k) => `Box ${b} is ${k === 1 ? "immediately above" : `${words[k]} places above`} box ${a}.`,
    before: (b, a, k) => `Box ${b} is ${k === 1 ? "immediately below" : `${words[k]} places below`} box ${a}.`,
    between: (a, b, k) => `${cap(words[k])} box${k === 1 ? " is" : "es are"} kept between box ${a} and box ${b}.`,
    who: (p) => `Which box is ${p}?`,
    ends: (a) => `Box ${a} is either at the top or at the bottom of the stack.`,
    at: (a, p) => `Box ${a} is ${p}.`,
    relAfter: (a, k) => `Which box is ${k === 1 ? "immediately above" : `${words[k]} places above`} box ${a}?`,
    relBefore: (a, k) => `Which box is ${k === 1 ? "immediately below" : `${words[k]} places below`} box ${a}?`,
    show: (l) => `Bottom to top: ${l.join(", ")}`,
  },
  day: {
    topic: "Day-based puzzle", n: 7, labels: DAYS,
    intro: (x) => `Seven persons, ${x.join(", ")}, attend a training session on seven different days of the same week, Monday to Sunday, not necessarily in the same order.`,
    place: (i) => `on ${DAYS[i]}`,
    after: (b, a, k) => `${b} attends ${k === 1 ? "on the day immediately after" : `${words[k]} days after`} ${a}.`,
    before: (b, a, k) => `${b} attends ${k === 1 ? "on the day immediately before" : `${words[k]} days before`} ${a}.`,
    between: (a, b, k) => `${cap(words[k])} person${k === 1 ? " attends" : "s attend"} between ${a} and ${b}.`,
    who: (p) => `Who attends the session ${p}?`,
    ends: (a) => `${a} attends either on Monday or on Sunday.`,
    at: (a, p) => `${a} attends ${p}.`,
    relAfter: (a, k) => `Who attends ${k === 1 ? "immediately" : `${words[k]} days`} after ${a}?`,
    relBefore: (a, k) => `Who attends ${k === 1 ? "immediately" : `${words[k]} days`} before ${a}?`,
    show: (l) => l.map((x, i) => `${DAYS[i]}: ${x}`).join(", "),
  },
  month: {
    topic: "Month-based puzzle", n: 7, labels: ["January", "February", "March", "April", "May", "June", "July"],
    intro: (x) => `Seven persons, ${x.join(", ")}, were born in seven different months of the same year, January to July, not necessarily in the same order.`,
    place: (i) => `in ${LINES.month.labels![i]}`,
    after: (b, a, k) => `${b} was born ${gap(k, "month", "after")} ${a}.`,
    before: (b, a, k) => `${b} was born ${gap(k, "month", "before")} ${a}.`,
    between: (a, b, k) => `${cap(words[k])} person${k === 1 ? " was" : "s were"} born between ${a} and ${b}.`,
    who: (p) => `Who was born ${p}?`,
    ends: (a) => `${a} was born either in January or in July.`,
    at: (a, p) => `${a} was born ${p}.`,
    relAfter: (a, k) => `Who was born ${gap(k, "month", "after")} ${a}?`,
    relBefore: (a, k) => `Who was born ${gap(k, "month", "before")} ${a}?`,
    show: (l) => l.map((x, i) => `${LINES.month.labels![i]}: ${x}`).join(", "),
  },
  year: {
    topic: "Year-based puzzle", n: 7, labels: ["1984", "1987", "1990", "1993", "1996", "1999", "2002"],
    intro: (x) => `Seven persons, ${x.join(", ")}, were born in seven different years: 1984, 1987, 1990, 1993, 1996, 1999 and 2002, not necessarily in the same order. Ages are taken as on the same date in 2026.`,
    place: (i) => `in ${LINES.year.labels![i]}`,
    after: (b, a, k) => `${b} is ${k * 3} years younger than ${a}.`,
    before: (b, a, k) => `${b} is ${k * 3} years older than ${a}.`,
    between: (a, b, k) => `${cap(words[k])} person${k === 1 ? " was" : "s were"} born between ${a} and ${b}.`,
    who: (p) => `Who was born ${p}?`,
    ends: (a) => `${a} is either the oldest or the youngest.`,
    at: (a, p) => `${a} was born ${p}.`,
    relAfter: (a, k) => `Who is ${k * 3} years younger than ${a}?`,
    relBefore: (a, k) => `Who is ${k * 3} years older than ${a}?`,
    show: (l) => l.map((x, i) => `${LINES.year.labels![i]}: ${x}`).join(", "),
  },
};

export function linePuzzle(rng: Rng, kind: keyof typeof LINES): Draft[] {
  const L = LINES[kind], n = L.n;
  const names = kind === "box" ? ["A", "B", "C", "D", "E", "F", "G", "H"] : rng.sample(NAMES, n).sort();
  const space = permutations(n), sol = rng.pick(space);
  const ids = names.map((_, i) => i);
  const rel = (a: number, b: number, d: number): Clue => ({
    text: d > 0 ? L.after(names[b], names[a], d) : L.before(names[b], names[a], -d),
    test: (p) => p[b] - p[a] === d,
  });
  const btw = (a: number, b: number, k: number): Clue => ({ text: L.between(names[a], names[b], k), test: (p) => Math.abs(p[a] - p[b]) === k + 1 });
  const end = (a: number): Clue => ({ text: L.ends(names[a]), test: (p) => p[a] === 0 || p[a] === n - 1 });
  const at = (a: number, i: number): Clue => ({ text: L.at(names[a], L.place(i)), absolute: true, test: (p) => p[a] === i });

  const candidates: Clue[] = [];
  for (const a of ids) {
    candidates.push(at(a, sol[a]));
    if (sol[a] === 0 || sol[a] === n - 1) candidates.push(end(a));
    for (const b of ids) {
      const d = sol[b] - sol[a];
      if (a < b && Math.abs(d) > 1) candidates.push(btw(a, b, Math.abs(d) - 1));
      if (a !== b && Math.abs(d) <= 3 && rng.next() < 0.35) candidates.push(rel(a, b, d));
    }
  }
  const clues = chooseClues(rng, space, candidates, 1);
  const order = ids.map((i) => names[sol.indexOf(i)]);
  const passage: Passage = {
    directions: "Study the information carefully and answer the questions that follow.",
    text: L.intro(names),
    points: clues.map((c) => c.text),
  };
  const why = `${L.show(order)}.`;
  const person = (prompt: string, right: string, exclude: string[] = []) =>
    mcq(rng, L.topic, prompt, [right, ...rng.sample(names.filter((x) => x !== right && !exclude.includes(x)), 4)], why, passage);

  const free = rng.shuffle(ids.filter((i) => !clues.some((c) => c.absolute && c.text === at(names.indexOf(order[i]), i).text)));
  const [x, y] = rng.sample(ids, 2);
  const k1 = rng.int(1, 3), a1 = rng.int(0, n - 1 - k1), k2 = rng.int(1, 3), b1 = rng.int(k2, n - 1);
  const between = Math.abs(sol[x] - sol[y]) - 1;
  return [
    person(L.who(L.place(free[0])), order[free[0]]),
    person(L.relAfter(order[a1], k1), order[a1 + k1], [order[a1]]),
    fixed(L.topic, `How many ${{ row: "persons sit", box: "boxes are kept", day: "persons attend", month: "persons were born", year: "persons were born" }[kind]} between ${names[x]} and ${names[y]}?`, COUNT, Math.min(between, 4), why, passage),
    person(L.relBefore(order[b1], k2), order[b1 - k2], [order[b1]]),
    truth(rng, L.topic, sol, clues, () => {
      const [a, b] = rng.sample(ids, 2);
      return rng.next() < 0.5 ? btw(Math.min(a, b), Math.max(a, b), rng.int(1, 4)) : rel(a, b, rng.pick([-3, -2, -1, 1, 2, 3]));
    }, passage),
  ];
}

/* ---------- Eight round a table, facing the centre ---------- */

export function circlePuzzle(rng: Rng): Draft[] {
  const names = rng.sample(NAMES, 8).sort(), ids = names.map((_, i) => i);
  const space = circle(), sol = rng.pick(space), topic = "Circular seating";
  const mod = (x: number) => ((x % 8) + 8) % 8;
  // Seats are numbered clockwise. Facing the centre, clockwise is to one's left.
  const left = (a: number, b: number, k: number): Clue => ({
    text: k === 4 ? `${names[b]} sits opposite ${names[a]}.` : k < 4 ? `${names[b]} sits ${k === 1 ? "to the immediate" : `${ordinal(k)} to the`} left of ${names[a]}.` : `${names[b]} sits ${k === 7 ? "to the immediate" : `${ordinal(8 - k)} to the`} right of ${names[a]}.`,
    test: (p) => mod(p[b] - p[a]) === k,
  });
  const apart = (a: number, b: number): Clue => ({ text: `${names[a]} is not an immediate neighbour of ${names[b]}.`, test: (p) => ![1, 7].includes(mod(p[a] - p[b])) });
  const btw = (a: number, b: number, k: number): Clue => ({
    text: `${cap(words[k])} person${k === 1 ? " sits" : "s sit"} between ${names[a]} and ${names[b]} when counted from the left of ${names[a]}.`,
    test: (p) => mod(p[b] - p[a]) === k + 1,
  });
  const candidates: Clue[] = [];
  for (const a of ids) for (const b of ids) {
    if (a === b) continue;
    const k = mod(sol[b] - sol[a]);
    if (rng.next() < 0.4) candidates.push(left(a, b, k));
    if (a < b && k !== 1 && k !== 7 && rng.next() < 0.5) candidates.push(apart(a, b));
    if (k > 1 && k < 6 && rng.next() < 0.3) candidates.push(btw(a, b, k - 1));
  }
  // Guarantee solvability even if the random draw left a gap.
  for (let i = 1; i < 8; i++) candidates.push(left(i - 1, i, mod(sol[i] - sol[i - 1])));
  const clues = chooseClues(rng, space, candidates, 9);
  const seat = (i: number) => names[sol.indexOf(mod(i))];
  const passage: Passage = {
    directions: "Study the information carefully and answer the questions that follow.",
    text: `Eight persons, ${names.join(", ")}, sit around a circular table facing the centre, not necessarily in the same order.`,
    points: clues.map((c) => c.text),
  };
  const why = `Clockwise from ${seat(0)}: ${ids.map((i) => seat(i)).join(", ")}.`;
  const person = (prompt: string, right: string, not: string) =>
    mcq(rng, topic, prompt, [right, ...rng.sample(names.filter((x) => x !== right && x !== not), 4)], why, passage);
  const [a, b, c, d, e] = rng.sample(ids, 5);
  const k1 = rng.int(1, 3), k2 = rng.int(1, 3);
  const nb = [seat(d - 1), seat(d + 1)].sort().join(" and ");
  const wrongPairs = new Set<string>();
  while (wrongPairs.size < 4) {
    const pair = rng.sample(names.filter((x) => x !== seat(d)), 2).sort().join(" and ");
    if (pair !== nb) wrongPairs.add(pair);
  }
  const gapN = mod(sol[c] - sol[e]) - 1;
  return [
    person(`Who sits opposite ${seat(a)}?`, seat(a + 4), seat(a)),
    person(`Who sits ${k1 === 1 ? "to the immediate" : `${ordinal(k1)} to the`} left of ${seat(b)}?`, seat(b + k1), seat(b)),
    person(`Who sits ${k2 === 1 ? "to the immediate" : `${ordinal(k2)} to the`} right of ${seat(c)}?`, seat(c - k2), seat(c)),
    mcq(rng, topic, `Who are the immediate neighbours of ${seat(d)}?`, [nb, ...wrongPairs], why, passage),
    fixed(topic, `How many persons sit between ${names[e]} and ${names[c]} when counted from the left of ${names[e]}?`, COUNT, Math.min(gapN, 4), why, passage),
  ];
}

/* ---------- Two parallel rows facing each other ---------- */

export function parallelPuzzle(rng: Rng): Draft[] {
  const all = rng.sample(NAMES, 10), names = [...all.slice(0, 5).sort(), ...all.slice(5).sort()];
  const space = pairs(5), sol = rng.pick(space), topic = "Parallel rows";
  const ids = names.map((_, i) => i), row = (i: number) => (i < 5 ? 0 : 1);
  // Columns run west to east. Row 1 faces south (right = west); row 2 faces north (right = east).
  const sense = (i: number) => (row(i) === 0 ? -1 : 1);
  const side = (k: number) => `${Math.abs(k) === 1 ? "to the immediate" : `${ordinal(Math.abs(k))} to the`} ${k > 0 ? "right" : "left"}`;
  const same = (a: number, b: number, k: number): Clue => ({ text: `${names[b]} sits ${side(k)} of ${names[a]}.`, test: (p) => (p[b] - p[a]) * sense(a) === k });
  const cross = (a: number, b: number, k: number): Clue =>
    k === 0
      ? { text: `${names[a]} sits opposite ${names[b]}.`, test: (p) => p[a] === p[b] }
      : { text: `The one who faces ${names[a]} sits ${side(k)} of ${names[b]}.`, test: (p) => (p[a] - p[b]) * sense(b) === k };
  const end = (a: number): Clue => ({ text: `${names[a]} sits at an extreme end of the row.`, test: (p) => p[a] === 0 || p[a] === 4 });
  const candidates: Clue[] = [];
  for (const a of ids) {
    if (sol[a] === 0 || sol[a] === 4) candidates.push({ ...end(a) });
    for (const b of ids) {
      if (a === b) continue;
      const k = (sol[b] - sol[a]) * sense(a);
      if (row(a) === row(b)) {
        if (rng.next() < 0.5) candidates.push(same(a, b, k));
      } else candidates.push(cross(a, b, (sol[a] - sol[b]) * sense(b)));
    }
  }
  // A left/right clue fixes direction, so the mirror image is always excluded by `same` clues.
  const clues = chooseClues(rng, space, candidates, 9);
  const at = (r: number, c: number) => names[ids.find((i) => row(i) === r && sol[i] === c)!];
  const passage: Passage = {
    directions: "Study the information carefully and answer the questions that follow.",
    text: `Ten persons sit in two parallel rows of five each, so that each person in one row faces a person in the other. ${names.slice(0, 5).join(", ")} sit in row 1 facing south. ${names.slice(5).join(", ")} sit in row 2 facing north.`,
    points: clues.map((c) => c.text),
  };
  const cols = [0, 1, 2, 3, 4];
  const why = `West to east. Row 1: ${cols.map((c) => at(0, c)).join(", ")}. Row 2: ${cols.map((c) => at(1, c)).join(", ")}.`;
  const person = (prompt: string, right: string, not: string[]) =>
    mcq(rng, topic, prompt, [right, ...rng.sample(names.filter((x) => x !== right && !not.includes(x)), 4)], why, passage);
  const [a, b] = rng.sample(cols, 2);
  const k = rng.int(1, 2), c = rng.int(0, 4 - k), m = rng.int(0, 3);
  const r = rng.int(0, 1), pairOf = (x: number, y: number) => [x, y].map((c) => at(r, c)).sort().join(" and ");
  const ends = pairOf(0, 4);
  const others = rng.sample([[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [1, 4], [2, 3], [2, 4], [3, 4]].map(([x, y]) => pairOf(x, y)), 4);
  return [
    person(`Who sits opposite ${at(0, a)}?`, at(1, a), [at(0, a)]),
    person(`Who sits ${side(k)} of ${at(1, c)}?`, at(1, c + k), [at(1, c)]),
    mcq(rng, topic, `Who sit at the extreme ends of row ${r + 1}?`, [ends, ...others], why, passage),
    person(`Who faces the person sitting to the immediate left of ${at(0, m)}?`, at(1, m + 1), [at(0, m), at(0, m + 1)]),
    person(`Who sits diagonally opposite ${at(1, b === 0 || b === 4 ? b : 0)}, at the other end of the facing row?`, at(0, 4 - (b === 0 || b === 4 ? b : 0)), [at(1, b === 0 || b === 4 ? b : 0)]),
  ];
}

/* ---------- Five floors, five persons, five attributes ---------- */

export function floorPuzzle(rng: Rng): Draft[] {
  const people = rng.sample(NAMES, 5).sort();
  const attr = rng.pick([
    { v: ["Agra", "Bhopal", "Cuttack", "Delhi", "Erode"], one: (x: string) => `the one from ${x}`, ask: "Which city does {p} belong to?", desc: "Each belongs to a different city" },
    { v: ["SBI", "PNB", "Canara Bank", "UCO Bank", "Indian Bank"], one: (x: string) => `the one who works in ${x}`, ask: "In which bank does {p} work?", desc: "Each works in a different bank" },
    { v: ["Physics", "History", "Botany", "Economics", "Law"], one: (x: string) => `the one who studies ${x}`, ask: "Which subject does {p} study?", desc: "Each studies a different subject" },
  ]);
  const label = (i: number) => (i < 5 ? people[i] : attr.v[i - 5]), noun = (i: number) => (i < 5 ? people[i] : attr.one(attr.v[i - 5]));
  const space = pairs(5), sol = rng.pick(space), topic = "Floor puzzle", ids = Array.from({ length: 10 }, (_, i) => i);
  const rel = (a: number, b: number, d: number): Clue => {
    const k = Math.abs(d);
    return {
      text: d === 0 ? `${cap(noun(Math.max(a, b)))} is ${label(Math.min(a, b))}.` : `${cap(noun(b))} lives ${k === 1 ? "immediately" : `${words[k]} floors`} ${d > 0 ? "above" : "below"} ${noun(a)}.`,
      test: (p) => p[b] - p[a] === d,
    };
  };
  const btw = (a: number, b: number, k: number): Clue => ({ text: `${cap(words[k])} person${k === 1 ? " lives" : "s live"} between ${noun(a)} and ${noun(b)}.`, test: (p) => Math.abs(p[a] - p[b]) === k + 1 });
  const at = (a: number, f: number): Clue => ({ text: `${cap(noun(a))} lives on floor ${f + 1}.`, absolute: true, test: (p) => p[a] === f });
  const not = (a: number, b: number): Clue => ({ text: `${cap(noun(b))} is not ${label(a)}.`, test: (p) => p[a] !== p[b] });
  const candidates: Clue[] = [];
  for (const a of ids) {
    candidates.push(at(a, sol[a]));
    for (const b of ids) {
      if (a === b) continue;
      const d = sol[b] - sol[a];
      if (d !== 0 && rng.next() < 0.3) candidates.push(rel(a, b, d));
      if (a < b && d === 0 && rng.next() < 0.25) candidates.push(rel(a, b, 0));
      if (a < b && Math.abs(d) > 1) candidates.push(btw(a, b, Math.abs(d) - 1));
      if (a < 5 && b >= 5 && d !== 0 && rng.next() < 0.3) candidates.push(not(a, b));
    }
  }
  const clues = chooseClues(rng, space, candidates, 1);
  const passage: Passage = {
    directions: "Study the information carefully and answer the questions that follow.",
    text: `Five persons, ${people.join(", ")}, live on five different floors of a building. The ground floor is floor 1 and the topmost is floor 5. ${attr.desc}: ${attr.v.join(", ")}.`,
    points: clues.map((c) => c.text),
  };
  const P = (f: number) => ids.find((i) => i < 5 && sol[i] === f)!, V = (f: number) => ids.find((i) => i >= 5 && sol[i] === f)!;
  const why = [4, 3, 2, 1, 0].map((f) => `Floor ${f + 1}: ${label(P(f))}, ${label(V(f))}`).join("; ") + ".";
  const [a, b, c, d] = rng.sample([0, 1, 2, 3, 4], 4);
  const floors = [1, 2, 3, 4, 5].map((f) => `Floor ${f}`);
  const all = (right: string, list: string[]) => [right, ...list.filter((x) => x !== right)];
  return [
    mcq(rng, topic, attr.ask.replace("{p}", label(P(a))), all(label(V(a)), attr.v), why, passage),
    fixed(topic, `On which floor does ${label(P(b))} live?`, floors, b, why, passage),
    fixed(topic, `How many persons live between ${label(P(c))} and ${noun(V(d))}?`, COUNT, Math.abs(c - d) - 1, why, passage),
    mcq(rng, topic, `Who is ${noun(V(d))}?`, all(label(P(d)), people), why, passage),
    truth(rng, topic, sol, clues, () => {
      const [x, y] = rng.sample(ids, 2);
      return rng.next() < 0.5 ? rel(x, y, rng.pick([-2, -1, 1, 2])) : at(x, rng.int(0, 4));
    }, passage),
  ];
}
