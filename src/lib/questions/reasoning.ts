import type { Passage } from "../types";
import { type Draft, fixed, mcq, numeric, type Rng } from "./kit";

const CONCLUSIONS = [
  "Only conclusion I follows",
  "Only conclusion II follows",
  "Either conclusion I or II follows",
  "Neither conclusion I nor II follows",
  "Both conclusions I and II follow",
];
const verdict = (one: boolean, two: boolean, either: boolean) => (one && two ? 4 : one ? 0 : two ? 1 : either ? 2 : 3);

/* ---------- Syllogism: every Venn arrangement is checked ---------- */

type Quant = "all" | "some" | "no" | "few" | "somenot" | "canall";
const SAY: Record<Quant, (a: string, b: string) => string> = {
  all: (a, b) => `All ${a} are ${b}.`,
  some: (a, b) => `Some ${a} are ${b}.`,
  no: (a, b) => `No ${a.replace(/s$/, "")} is a ${b.replace(/s$/, "")}.`,
  few: (a, b) => `Only a few ${a} are ${b}.`,
  somenot: (a, b) => `Some ${a} are not ${b}.`,
  canall: (a, b) => `All ${a} being ${b} is a possibility.`,
};
const NOUNS = ["pens", "books", "chairs", "lamps", "clocks", "rivers", "clouds", "coins", "doors", "maps", "trains", "stamps", "kites", "drums", "ropes"];

function holds(q: Quant, model: number, a: number, b: number, regions: number) {
  let both = false, onlyA = false;
  for (let r = 1; r < regions; r++) {
    if (!(model & (1 << (r - 1))) || !(r & (1 << a))) continue;
    if (r & (1 << b)) both = true;
    else onlyA = true;
  }
  if (q === "all") return !onlyA;
  if (q === "some") return both;
  if (q === "no") return !both;
  if (q === "somenot") return onlyA;
  return both && onlyA; // few
}

export function syllogism(rng: Rng, count: number): Draft[] {
  const out: Draft[] = [];
  const used = new Set<number>();
  for (let guard = 0; out.length < count && guard < 400; guard++) {
    const k = 4, regions = 1 << k, w = rng.sample(NOUNS, k);
    const st = [0, 1, 2].map((i) => ({ q: rng.pick(["all", "some", "no", "few", "all"] as Quant[]), a: i, b: i + 1 }));
    const models: number[] = [];
    for (let m = 1; m < 1 << (regions - 1); m++) {
      let seen = 0;
      for (let r = 1; r < regions; r++) if (m & (1 << (r - 1))) seen |= r;
      if (seen !== regions - 1) continue; // no empty sets
      if (st.every((s) => holds(s.q, m, s.a, s.b, regions))) models.push(m);
    }
    if (!models.length) continue;
    const follows = (q: Quant, a: number, b: number) =>
      q === "canall" ? models.some((m) => holds("all", m, a, b, regions)) : models.every((m) => holds(q, m, a, b, regions));
    const far = [[0, 2], [1, 3], [0, 3], [2, 0], [3, 1], [3, 0]];
    const [a, b] = rng.pick(far);
    const pair = rng.next() < 0.35;
    const c1 = { q: pair ? ("some" as Quant) : rng.pick(["some", "no", "all", "somenot", "canall"] as Quant[]), a, b };
    const [c, d] = rng.pick(far.filter(([x, y]) => !(x === a && y === b)));
    const c2 = pair ? { q: "no" as Quant, a, b } : { q: rng.pick(["some", "no", "all", "somenot", "canall"] as Quant[]), a: c, b: d };
    const f1 = follows(c1.q, c1.a, c1.b), f2 = follows(c2.q, c2.a, c2.b);
    // "Some"/"No" on the same pair are complementary: exactly one must be true.
    const ans = verdict(f1, f2, pair && !f1 && !f2);
    if (used.has(ans) && used.size < Math.min(count, 5) && guard < 300) continue;
    used.add(ans);
    if (used.size === 5) used.clear();
    const say = (x: { q: Quant; a: number; b: number }) => SAY[x.q](w[x.a], w[x.b]);
    const note = (f: boolean, x: string) => `${x} ${f ? "holds in every possible arrangement" : "fails in at least one possible arrangement"}.`;
    out.push(fixed(
      "Syllogism",
      `Statements:\n${st.map(say).join("\n")}\nConclusions:\nI. ${say(c1)}\nII. ${say(c2)}`,
      CONCLUSIONS, ans,
      (c1.q === "canall" ? `I is ${f1 ? "" : "not "}possible.` : note(f1, "I")) + " " + (c2.q === "canall" ? `II is ${f2 ? "" : "not "}possible.` : note(f2, "II")) +
        (ans === 2 ? " They are complementary, so exactly one of them must be true." : ""),
    ));
  }
  if (out.length < count) throw new Error("syllogism generation failed");
  return out;
}

/* ---------- Inequality ---------- */

type Rel = "<" | "=" | ">";
const OPS: Record<string, Rel[]> = { ">": [">"], "≥": [">", "="], "=": ["="], "≤": ["<", "="], "<": ["<"] };

function relation(ops: string[]): Rel[] {
  const down = ops.every((o) => o !== "<" && o !== "≤"), up = ops.every((o) => o !== ">" && o !== "≥");
  if (down && up) return ["="];
  if (down) return ops.includes(">") ? [">"] : [">", "="];
  if (up) return ops.includes("<") ? ["<"] : ["<", "="];
  return ["<", "=", ">"];
}

export function inequality(rng: Rng, count: number): Draft[] {
  const out: Draft[] = [];
  const order = rng.shuffle([0, 1, 2, 3, 4]);
  for (let i = 0; i < count; i++) {
    const target = order[i % 5];
    for (;;) {
      const L = rng.sample("ABCDEFGHJKLMNPQRSTUVWXYZ".split(""), 6);
      const lean = rng.next() < 0.5 ? [">", "≥", "=", ">", "≥", "<"] : ["<", "≤", "=", "<", "≤", ">"];
      const ops = Array.from({ length: 5 }, () => rng.pick(lean));
      const between = (x: number, y: number) => relation(ops.slice(x, y));
      const span = () => {
        const x = rng.int(0, 3);
        return [x, rng.int(x + 2, 5)];
      };
      const [a, b] = span();
      let [c, d] = span();
      const op1 = rng.pick([">", "≥", "<", "≤", "="]);
      let op2 = rng.pick([">", "≥", "<", "≤", "="]);
      if (target === 2) {
        [c, d] = [a, b];
        op2 = rng.pick(Object.keys(OPS).filter((o) => !OPS[o].some((r) => OPS[op1].includes(r))));
      } else if (a === c && b === d) continue;
      const p1 = between(a, b), p2 = between(c, d);
      const f1 = p1.every((r) => OPS[op1].includes(r)), f2 = p2.every((r) => OPS[op2].includes(r));
      const either = a === c && b === d && !f1 && !f2 && p1.every((r) => OPS[op1].includes(r) || OPS[op2].includes(r)) && p1.some((r) => OPS[op1].includes(r)) && p1.some((r) => OPS[op2].includes(r));
      if (verdict(f1, f2, either) !== target) continue;
      const chain = L.map((l, j) => (j < 5 ? `${l} ${ops[j]} ` : l)).join("");
      const tell = (x: number, y: number, p: Rel[]) => `${L[x]} ${p.length === 3 ? "and" : p.length === 1 ? p[0] : p[0] === ">" ? "≥" : "≤"} ${L[y]}${p.length === 3 ? " cannot be compared" : ""}`;
      out.push(fixed("Inequality", `Statement: ${chain}\nConclusions:\nI. ${L[a]} ${op1} ${L[b]}\nII. ${L[c]} ${op2} ${L[d]}`, CONCLUSIONS, target, `From the chain: ${[...new Set([tell(a, b, p1), tell(c, d, p2)])].join("; ")}. ${CONCLUSIONS[target]}.`));
      break;
    }
  }
  return out;
}

/* ---------- Direction sense (set of 3) ---------- */

export function direction(rng: Rng): Draft[] {
  const [x, y, h] = rng.pick([[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17], [9, 12, 15], [12, 16, 20]]);
  const [east, north] = [rng.pick([-1, 1]), rng.pick([-1, 1])];
  const EW = (s: number) => (s > 0 ? "east" : "west"), NS = (s: number) => (s > 0 ? "north" : "south");
  const a = rng.int(4, 12), b = rng.int(2, 9);
  // P → Q → R → S → T: net displacement is x along east/west and y along north/south.
  const legs = [`${a} m ${NS(-north)} to reach point Q`, `${x + b} m ${EW(east)} to reach point R`, `${a + y} m ${NS(north)} to reach point S`, `${b} m ${EW(-east)} to reach point T`];
  const passage: Passage = {
    directions: "Read the information and answer the questions that follow.",
    text: `A person starts from point P and walks ${legs[0]}. From there the person walks ${legs[1]}, then ${legs[2]}, and finally ${legs[3]}.`,
  };
  const dirs = ["North-east", "North-west", "South-east", "South-west"];
  const dir = (n: number, e: number) => dirs[(n > 0 ? 0 : 2) + (e > 0 ? 0 : 1)];
  const right = dir(north, east), back = dir(-north, -east);
  const opts = (r: string) => [r, ...dirs.filter((d) => d !== r), rng.pick(["North", "South", "East", "West"])];
  const why = `Net movement from P to T is ${x} m ${EW(east)} and ${y} m ${NS(north)}.`;
  return [
    numeric(rng, "Direction sense", "What is the shortest distance between P and T?", h, 2, (n) => `${n} m`, `${why} Distance = √(${x}² + ${y}²) = ${h} m.`, passage),
    mcq(rng, "Direction sense", "In which direction is T with respect to P?", opts(right), why, passage),
    mcq(rng, "Direction sense", "In which direction is P with respect to T?", opts(back), why, passage),
  ];
}

const nth = (n: number) => `${n}${n === 3 ? "rd" : "th"}`;

/* ---------- Alphanumeric series (set of 5) ---------- */

export function alphanumeric(rng: Rng): Draft[] {
  const letters = rng.sample("ABDEFGHJKMNPQRTUVWXYZ".split(""), 13), digits = rng.sample("123456789".split(""), 7), signs = rng.sample("@#$%&*©★".split(""), 6);
  const s = rng.shuffle([...letters, ...digits, ...signs]), n = s.length;
  const L = (c?: string) => !!c && /[A-Z]/.test(c), D = (c?: string) => !!c && /[0-9]/.test(c), S = (c?: string) => !!c && !L(c) && !D(c);
  const passage: Passage = { directions: "Study the following arrangement and answer the questions that follow.", text: s.join("  ") };
  const COUNT = ["None", "One", "Two", "Three", "More than three"], topic = "Alphanumeric series";
  const tally = (name: string, f: (i: number) => boolean) => {
    const hit = s.map((_, i) => i).filter(f);
    return fixed(topic, name, COUNT, Math.min(hit.length, 4), hit.length ? `Matches: ${hit.map((i) => s.slice(Math.max(0, i - 1), i + 2).join(" ")).join("; ")}.` : "There is no such case.", passage);
  };
  const pick = (prompt: string, i: number, why: string) => mcq(rng, topic, prompt, [s[i], ...rng.sample(s.filter((c) => c !== s[i]), 4)], why, passage);
  const l = rng.int(12, 18), off = rng.int(3, 7), r = rng.int(10, 15), up = rng.int(3, 7);
  const kept = s.filter((c) => !S(c)), m = rng.int(6, 12);
  return [
    tally("How many symbols are immediately preceded by a letter and immediately followed by a number?", (i) => S(s[i]) && L(s[i - 1]) && D(s[i + 1])),
    pick(`Which element is ${nth(off)} to the left of the ${l}th element from the left end?`, l - off - 1, `Position = ${l} − ${off} = ${l - off} from the left.`),
    tally("How many numbers are immediately followed by a letter?", (i) => D(s[i]) && L(s[i + 1])),
    pick(`Which element is ${nth(up)} to the right of the ${r}th element from the right end?`, n - r + up, `Position = ${r} − ${up} = ${r - up} from the right.`),
    mcq(rng, topic, `If all symbols are dropped, which element is ${m}th from the left end?`, [kept[m - 1], ...rng.sample(s.filter((c) => c !== kept[m - 1]), 4)], `Without symbols: ${kept.join(" ")}.`, passage),
  ];
}

/* ---------- Word-based singles ---------- */

const PAIR_WORDS = ["CUSTOMER", "FINANCE", "DEPOSIT", "MANAGER", "BALANCE", "INTEREST", "ACCOUNT", "PAYMENT", "CREDIT", "TRANSFER", "SECURITY", "BRANCHES", "HOLDING", "MORTGAGE"];
export function letterPair(rng: Rng, count: number): Draft[] {
  return rng.sample(PAIR_WORDS, count).map((w) => {
    const hits: string[] = [];
    for (let i = 0; i < w.length; i++) for (let j = i + 1; j < w.length; j++) if (Math.abs(w.charCodeAt(i) - w.charCodeAt(j)) === j - i) hits.push(w[i] + w[j]);
    return fixed("Letter pairs", `How many pairs of letters are there in the word ${w}, each of which has as many letters between them in the word (in both forward and backward directions) as in the English alphabet?`, ["None", "One", "Two", "Three", "More than three"], Math.min(hits.length, 4), hits.length ? `Pairs: ${hits.join(", ")}.` : "No pair satisfies the condition.");
  });
}

export function meaningfulWord(rng: Rng): Draft {
  const [letters, words] = rng.pick([["N, O, W", "NOW, OWN, WON"], ["A, R, T", "ART, RAT, TAR"], ["A, E, T", "ATE, EAT, TEA"], ["O, P, S, T", "STOP, SPOT, POST, POTS, TOPS, OPTS"], ["A, E, L, P", "LEAP, PALE, PEAL, PLEA"]] as const);
  const n = words.split(",").length;
  return fixed("Meaningful words", `How many meaningful English words can be formed with the letters ${letters}, using each letter exactly once in each word?`, ["None", "One", "Two", "Three", "More than three"], Math.min(n, 4), `Words: ${words}.`);
}

/* ---------- Coding ---------- */

export function coding(rng: Rng, count: number): Draft[] {
  const vocab = ["bank", "loan", "rate", "fund", "cash", "card", "gold", "note", "sale", "rent", "risk", "bond"];
  const syl = ["ka", "ro", "ti", "mu", "ze", "pa", "ni", "vo", "la", "si", "du", "he"];
  return Array.from({ length: count }, () => {
    const [a, b, c, d, e] = rng.sample(vocab, 5), [A, B, C, D, E] = rng.sample(syl, 5);
    const line = (ws: string[], cs: string[]) => `'${ws.join(" ")}' is written as '${rng.shuffle(cs).join(" ")}'`;
    return mcq(rng, "Coding-decoding", `In a certain code language:\n${line([a, b, c], [A, B, C])}\n${line([b, d, e], [B, D, E])}\n${line([a, d, b], [A, D, B])}\nWhat is the code for '${c}'?`, [C, A, B, D, E], `'${b}' is common to all three, so ${b} = ${B}. '${a}' is common to lines 1 and 3, so ${a} = ${A}. The remaining code in line 1 is ${c} = ${C}.`);
  });
}

/* ---------- Computer aptitude ---------- */

const COMPUTER: [string, string[], string][] = [
  ["Which memory loses its contents when power is switched off?", ["RAM", "ROM", "Hard disk", "Flash drive", "Optical disc"], "RAM is volatile memory."],
  ["What is the decimal value of the binary number 101101?", ["45", "43", "46", "53", "37"], "32 + 8 + 4 + 1 = 45."],
  ["Which protocol is used to send e-mail between mail servers?", ["SMTP", "HTTP", "FTP", "DHCP", "ARP"], "SMTP stands for Simple Mail Transfer Protocol."],
  ["What does DNS do?", ["Translates domain names into IP addresses", "Encrypts web pages", "Assigns MAC addresses", "Scans for viruses", "Compresses files"], "The Domain Name System maps names to IP addresses."],
  ["Which shortcut reverses the last action in most Windows applications?", ["Ctrl + Z", "Ctrl + Y", "Ctrl + X", "Ctrl + U", "Ctrl + R"], "Ctrl + Z is Undo."],
  ["Which key in a database table uniquely identifies each record?", ["Primary key", "Foreign key", "Index key", "Shared key", "Public key"], "A primary key is unique and cannot be null."],
  ["An attack that tricks users into giving passwords through fake e-mails or sites is called:", ["Phishing", "Defragmentation", "Spooling", "Caching", "Multiplexing"], "Phishing relies on impersonation."],
  ["How many bits make one byte?", ["8", "4", "16", "32", "2"], "1 byte = 8 bits."],
  ["Which part of the CPU performs arithmetic and comparison operations?", ["ALU", "Control unit", "Program counter", "Bus", "Register file"], "ALU stands for Arithmetic Logic Unit."],
  ["Which of the following is an operating system?", ["Linux", "Oracle Database", "MS Excel", "Chrome", "Photoshop"], "Linux is an operating system; the others are applications."],
  ["What is the hexadecimal equivalent of decimal 26?", ["1A", "1B", "A1", "2A", "16"], "26 = 1 × 16 + 10, which is 1A."],
  ["In a spreadsheet, which symbol must a formula begin with?", ["=", "#", "&", "%", "@"], "Formulas start with the equals sign."],
];
export function computer(rng: Rng, count: number): Draft[] {
  return rng.sample(COMPUTER, count).map(([q, o, s]) => mcq(rng, "Computer aptitude", q, o, s));
}
