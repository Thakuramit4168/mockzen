import type { Passage } from "../types";
import { type Draft, fixed, gcd, inr, mcq, NAMES, numeric, ratio, type Rng, round } from "./kit";

const n0 = (n: number) => String(n);
const pct = (n: number) => `${n}%`;

/* ---------- Simplification ---------- */

export function simplification(rng: Rng, count: number): Draft[] {
  const make = [
    () => {
      const p = rng.pick([15, 20, 25, 35, 40, 45, 60]), base = rng.int(6, 24) * 20, sq = rng.int(6, 19);
      const v = (p * base) / 100 + sq * sq;
      return { q: `${p}% of ${base} + ${sq}² = ?`, v, s: `${(p * base) / 100} + ${sq * sq} = ${v}` };
    },
    () => {
      const r = rng.int(12, 29), m = rng.int(6, 15), c = rng.int(21, 69), v = r * m - c;
      return { q: `√${r * r} × ${m} − ${c} = ?`, v, s: `${r} × ${m} − ${c} = ${r * m} − ${c} = ${v}` };
    },
    () => {
      const d = rng.int(4, 12), k = rng.int(11, 28), m = rng.int(3, 9), a = rng.int(35, 120), v = k * m + a;
      return { q: `${d * k} ÷ ${d} × ${m} + ${a} = ?`, v, s: `${k} × ${m} + ${a} = ${k * m} + ${a} = ${v}` };
    },
    () => {
      const [a, b] = rng.pick([[3, 8], [5, 6], [4, 9], [2, 7], [3, 5], [5, 8]]);
      const base = b * rng.int(8, 30), p = rng.pick([10, 20, 30, 50]), c = rng.int(5, 20) * 10;
      const v = (a * base) / b + (p * c) / 100;
      return { q: `${a}/${b} of ${base} + ${p}% of ${c} = ?`, v, s: `${(a * base) / b} + ${(p * c) / 100} = ${v}` };
    },
    () => {
      const c = rng.int(4, 9), a = rng.int(12, 19), b = rng.int(15, 60), v = c ** 3 + a * 10 - b;
      return { q: `${c}³ + ${a} × 10 − ${b} = ?`, v, s: `${c ** 3} + ${a * 10} − ${b} = ${v}` };
    },
    () => {
      const v = rng.int(12, 48), a = rng.int(6, 15), b = rng.int(20, 80);
      return { q: `? × ${a} + ${b} = ${v * a + b}`, v, s: `? = (${v * a + b} − ${b}) ÷ ${a} = ${v * a} ÷ ${a} = ${v}` };
    },
  ];
  const order = rng.shuffle(make);
  return Array.from({ length: count }, (_, i) => {
    const { q, v, s } = order[i % order.length]();
    return numeric(rng, "Simplification", `What value should come in place of the question mark (?)\n${q}`, v, rng.pick([2, 4, 5, 10]), n0, s);
  });
}

export function approximation(rng: Rng, count: number): Draft[] {
  return Array.from({ length: count }, () => {
    const p = rng.pick([20, 25, 30, 40]), b = rng.int(8, 30) * 20, r = rng.int(12, 25), m = rng.int(4, 9);
    const v = (p * b) / 100 + r * m;
    return numeric(
      rng, "Approximation",
      `What approximate value should come in place of the question mark (?)\n${p - 1}.98% of ${b}.03 + √${r * r + 1} × ${m - 1}.99 ≈ ?`,
      v, rng.pick([12, 15, 20]), n0, `Round each term: ${p}% of ${b} + ${r} × ${m} = ${(p * b) / 100} + ${r * m} = ${v}`,
    );
  });
}

/* ---------- Number series ---------- */

export function series(rng: Rng, count: number): Draft[] {
  const kinds = [
    () => {
      const t = [rng.int(5, 30)], a = rng.int(3, 9), b = rng.int(3, 7);
      for (let i = 0; i < 5; i++) t.push(t[i] + a + b * i);
      return { t, s: `Differences rise by ${b}: ${a}, ${a + b}, ${a + 2 * b}, …` };
    },
    () => {
      const t = [rng.int(3, 9)], m = 2, c = rng.int(1, 7);
      for (let i = 0; i < 5; i++) t.push(t[i] * m + c);
      return { t, s: `Each term is the previous term × 2 + ${c}.` };
    },
    () => {
      const t = [rng.int(10, 60)], k = rng.int(2, 6);
      for (let i = 0; i < 5; i++) t.push(t[i] + (k + i) ** 2);
      return { t, s: `Consecutive squares are added: ${k}², ${k + 1}², ${k + 2}², …` };
    },
    () => {
      const t = [rng.int(2, 6)];
      for (let i = 0; i < 5; i++) t.push(t[i] * (i + 1) + (i + 1));
      return { t, s: "Pattern: ×1 + 1, ×2 + 2, ×3 + 3, ×4 + 4, ×5 + 5." };
    },
    () => {
      const t = [rng.int(4, 25)], k = rng.int(1, 3);
      for (let i = 0; i < 5; i++) t.push(t[i] + (k + i) ** 3);
      return { t, s: `Consecutive cubes are added: ${k}³, ${k + 1}³, ${k + 2}³, …` };
    },
    () => {
      const t = [rng.int(1, 6) * 16];
      for (const m of [0.5, 1, 1.5, 2, 2.5]) t.push(t[t.length - 1] * m);
      return { t, s: "Pattern: ×0.5, ×1, ×1.5, ×2, ×2.5." };
    },
  ];
  const order = rng.shuffle(kinds);
  return Array.from({ length: count }, (_, i) => {
    const { t, s } = order[i % order.length]();
    const hide = rng.int(2, 5);
    const shown = t.map((x, j) => (j === hide ? "?" : x)).join(", ");
    return numeric(rng, "Number series", `Find the missing number in the series:\n${shown}`, t[hide], rng.pick([3, 4, 6]), n0, `${s} Missing term = ${t[hide]}.`);
  });
}

/* ---------- Quadratic comparison ---------- */

export function quadratic(rng: Rng, count: number): Draft[] {
  const OPTS = ["x > y", "x ≥ y", "x < y", "x ≤ y", "x = y or no relation can be established"];
  const eq = (v: string, a: number, b: number) => {
    const sum = -(a + b), prod = a * b;
    const mid = sum === 0 ? "" : ` ${sum > 0 ? "+" : "−"} ${Math.abs(sum) === 1 ? "" : Math.abs(sum)}${v}`;
    return `${v}²${mid} ${prod >= 0 ? "+" : "−"} ${Math.abs(prod)} = 0`;
  };
  const root = () => rng.pick([-1, 1]) * rng.int(2, 13);
  return Array.from({ length: count }, (_, i) => {
    const target = (i + rng.int(0, 1)) % 5;
    for (;;) {
      const x = [root(), root()], y = [root(), root()];
      if (target === 1 || target === 3) y[0] = x[0];
      const lo = Math.min(...x), hi = Math.max(...x), lo2 = Math.min(...y), hi2 = Math.max(...y);
      const ans = lo > hi2 ? 0 : hi < lo2 ? 2 : lo === hi2 && hi === lo2 ? 4 : lo === hi2 ? 1 : hi === lo2 ? 3 : 4;
      if (ans !== target) continue;
      return fixed(
        "Quadratic equations",
        `Solve both equations and choose the correct relation between x and y.\nI. ${eq("x", x[0], x[1])}\nII. ${eq("y", y[0], y[1])}`,
        OPTS, ans, `x = ${x.join(", ")} and y = ${y.join(", ")}. So: ${OPTS[ans]}.`,
      );
    }
  });
}

/* ---------- Arithmetic word problems ---------- */

const ARITH: ((rng: Rng) => Draft)[] = [
  (rng) => {
    const cp = rng.int(8, 40) * 50, up = rng.pick([30, 40, 50, 60]), d = rng.pick([10, 20]);
    const mp = (cp * (100 + up)) / 100, sp = (mp * (100 - d)) / 100, profit = round(sp - cp);
    return numeric(rng, "Profit and loss", `A shopkeeper marks an article ${up}% above its cost price of ${inr(cp)} and allows a discount of ${d}%. What is the profit earned?`, profit, rng.pick([15, 20, 25]), inr, `Marked price = ${inr(mp)}. Selling price = ${inr(sp)}. Profit = ${inr(sp)} − ${inr(cp)} = ${inr(profit)}.`);
  },
  (rng) => {
    const p = rng.int(4, 20) * 1000, r = rng.pick([5, 10, 20]);
    const diff = (p * r * r) / 10000;
    return numeric(rng, "Simple and compound interest", `The difference between compound interest (compounded annually) and simple interest on a sum for 2 years at ${r}% per annum is ${inr(diff)}. Find the sum.`, p, rng.pick([500, 1000]), inr, `Difference for 2 years = P(r/100)². P = ${diff} ÷ (${r}/100)² = ${inr(p)}.`);
  },
  (rng) => {
    const p = rng.int(3, 15) * 1000, r = rng.pick([6, 8, 9, 11, 12]), t = rng.int(2, 5), si = (p * r * t) / 100;
    return numeric(rng, "Simple and compound interest", `What simple interest does ${inr(p)} earn in ${t} years at ${r}% per annum?`, si, 120, inr, `SI = ${p} × ${r} × ${t} ÷ 100 = ${inr(si)}.`);
  },
  (rng) => {
    const [a, b, t] = rng.pick([[10, 15, 6], [12, 24, 8], [20, 30, 12], [15, 30, 10], [18, 36, 12], [24, 40, 15], [21, 28, 12]]);
    const [A, B] = rng.sample(NAMES, 2);
    return numeric(rng, "Time and work", `${A} can finish a task in ${a} days and ${B} can finish it in ${b} days. Working together, in how many days will they finish it?`, t, 1, (n) => `${n} days`, `Combined time = (${a} × ${b}) ÷ (${a} + ${b}) = ${a * b} ÷ ${a + b} = ${t} days.`);
  },
  (rng) => {
    const [a, b, t] = rng.pick([[12, 18, 36], [10, 15, 30], [15, 20, 60], [8, 12, 24], [20, 30, 60], [9, 12, 36]]);
    return numeric(rng, "Pipes and cisterns", `Pipe A fills a tank in ${a} hours while pipe B empties the full tank in ${b} hours. If both are opened together on an empty tank, how long will it take to fill?`, t, 4, (n) => `${n} hours`, `Net rate = 1/${a} − 1/${b} = 1/${t}. Time = ${t} hours.`);
  },
  (rng) => {
    const v = rng.pick([72, 90, 108]), ms = (v * 5) / 18, t = rng.int(12, 24), train = rng.int(8, 14) * 10, plat = ms * t - train;
    return numeric(rng, "Speed, time and distance", `A train ${train} m long running at ${v} km/h crosses a platform in ${t} seconds. What is the length of the platform?`, plat, 20, (n) => `${n} m`, `Speed = ${ms} m/s. Distance = ${ms} × ${t} = ${ms * t} m. Platform = ${ms * t} − ${train} = ${plat} m.`);
  },
  (rng) => {
    const s = rng.int(2, 6), b = s + rng.int(5, 14), t = rng.int(2, 5), d = (b + s) * t;
    return numeric(rng, "Boats and streams", `A boat covers ${d} km downstream in ${t} hours. If the speed of the stream is ${s} km/h, how far will it travel upstream in ${t} hours?`, (b - s) * t, t, (n) => `${n} km`, `Downstream speed = ${b + s} km/h, so still-water speed = ${b} km/h. Upstream = ${b - s} × ${t} = ${(b - s) * t} km.`);
  },
  (rng) => {
    const n = rng.pick([20, 24, 30, 35, 40]), av = rng.int(42, 68), up = rng.pick([1, 2]), teacher = av + up * (n + 1);
    return numeric(rng, "Average", `The average weight of ${n} students is ${av} kg. When the teacher's weight is included, the average rises by ${up} kg. What is the teacher's weight?`, teacher, 3, (x) => `${x} kg`, `Teacher = old average + rise × new count = ${av} + ${up} × ${n + 1} = ${teacher} kg.`);
  },
  (rng) => {
    const [a, b] = rng.pick([[3, 5], [4, 7], [5, 7], [2, 3], [5, 8]]), k = rng.int(4, 9), y = rng.int(3, 8), [A, B] = rng.sample(NAMES, 2);
    return numeric(rng, "Ages", `The present ages of ${A} and ${B} are in the ratio ${a} : ${b}. The sum of their ages ${y} years from now will be ${(a + b) * k + 2 * y} years. What is ${B}'s present age?`, b * k, 3, (n) => `${n} years`, `Present sum = ${(a + b) * k}. One part = ${k}. ${B} = ${b} × ${k} = ${b * k} years.`);
  },
  (rng) => {
    const [a, b] = rng.pick([[7, 3], [3, 1], [4, 1], [5, 3], [5, 2]]), k = rng.int(6, 14), extra = (a - b) * k;
    return numeric(rng, "Mixture", `A vessel holds ${(a + b) * k} litres of milk and water in the ratio ${a} : ${b}. How much water must be added to make the ratio 1 : 1?`, extra, 3, (n) => `${n} litres`, `Milk = ${a * k} L, water = ${b * k} L. Water needed = ${a * k} − ${b * k} = ${extra} L.`);
  },
  (rng) => {
    const x = rng.int(3, 9), y = rng.int(3, 9), z = rng.int(3, 9), k = rng.int(6, 20) * 100, [A, B, C] = rng.sample(NAMES, 3), g = gcd(gcd(x, y), z);
    const total = ((x + y + z) / g) * k, share = (x / g) * k;
    return numeric(rng, "Partnership", `${A}, ${B} and ${C} invest ${inr(x * 1000)}, ${inr(y * 1000)} and ${inr(z * 1000)} in a business for one year. If the total profit is ${inr(total)}, what is ${A}'s share?`, share, 300, inr, `Profit is shared in the ratio ${x / g} : ${y / g} : ${z / g}. ${A} = ${x / g}/${(x + y + z) / g} × ${inr(total)} = ${inr(share)}.`);
  },
  (rng) => {
    const r = rng.int(3, 6), b = rng.int(3, 6), t = r + b, num = r * (r - 1), den = t * (t - 1);
    const f = (a: number, c: number) => `${a / gcd(a, c)}/${c / gcd(a, c)}`;
    const ans = f(num, den), wrong = new Set<string>();
    for (const [p, q] of [[b * (b - 1), den], [2 * r * b, den], [r * r, t * t], [r, t], [r * b, den], [num + 2, den], [num + 4, den], [num + 6, den]]) if (f(p, q) !== ans) wrong.add(f(p, q));
    return mcq(rng, "Probability", `A bag has ${r} red and ${b} blue balls. Two balls are drawn at random without replacement. What is the probability that both are red?`, [ans, ...[...wrong].slice(0, 4)], `P = (${r}/${t}) × (${r - 1}/${t - 1}) = ${ans}.`);
  },
  (rng) => {
    const l = rng.int(12, 30), b = l - rng.int(2, 8), w = rng.pick([1, 2]), area = (l + 2 * w) * (b + 2 * w) - l * b;
    return numeric(rng, "Mensuration", `A rectangular garden is ${l} m long and ${b} m wide. A path ${w} m wide runs around it on the outside. What is the area of the path?`, area, 8, (n) => `${n} m²`, `Outer area = ${l + 2 * w} × ${b + 2 * w} = ${(l + 2 * w) * (b + 2 * w)}. Garden = ${l * b}. Path = ${area} m².`);
  },
  (rng) => {
    const total = rng.int(10, 30) * 400, a = rng.pick([20, 25, 30]), rest = total * (100 - a) / 100, b = rng.pick([10, 20, 25, 40]), save = round(rest * (100 - b) / 100);
    return numeric(rng, "Percentage", `${rng.pick(NAMES)} earns ${inr(total)} a month, spends ${a}% on rent and ${b}% of the remainder on food, and saves the rest. What are the savings?`, save, 160, inr, `After rent: ${inr(rest)}. After food: ${100 - b}% of ${inr(rest)} = ${inr(save)}.`);
  },
  (rng) => {
    const [s, s2, t] = rng.pick([[40, 60, 3], [45, 60, 4], [50, 60, 2], [40, 50, 3], [60, 75, 2], [45, 60, 3], [50, 75, 4]]);
    const gap = s * t, meet = gap / (s2 - s);
    return numeric(rng, "Speed, time and distance", `A bus leaves a depot at ${s} km/h. A car leaves the same depot ${t} hours later at ${s2} km/h along the same route. After how many hours of driving will the car catch the bus?`, meet, 1, (n) => `${n} hours`, `Head start = ${s} × ${t} = ${gap} km. Relative speed = ${s2 - s} km/h. Time = ${gap} ÷ ${s2 - s} = ${meet} hours.`);
  },
];

export function arithmetic(rng: Rng, count: number): Draft[] {
  const order = rng.shuffle(ARITH);
  return Array.from({ length: count }, (_, i) => order[i % order.length](rng));
}

/* ---------- Data interpretation ---------- */

const SCENES = [
  { what: "laptops sold", by: ["Store A", "Store B", "Store C", "Store D", "Store E"], s: ["2024", "2025"] },
  { what: "loan applications received", by: ["Pune", "Jaipur", "Kochi", "Patna", "Surat"], s: ["Home loan", "Car loan"] },
  { what: "savings accounts opened", by: ["January", "February", "March", "April", "May"], s: ["Branch P", "Branch Q"] },
  { what: "candidates who appeared", by: ["Centre 1", "Centre 2", "Centre 3", "Centre 4", "Centre 5"], s: ["Male", "Female"] },
  { what: "tickets booked", by: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"], s: ["Online", "Counter"] },
  { what: "books issued", by: ["School L", "School M", "School N", "School O", "School P"], s: ["Fiction", "Non-fiction"] },
];

/** Five questions over a two-series data set shown as a bar chart, line chart or table. */
export function diTwoSeries(rng: Rng, kind: "bar" | "line" | "table"): Draft[] {
  const sc = rng.pick(SCENES);
  const [S, T] = sc.s;
  const pool = rng.shuffle(Array.from({ length: 21 }, (_, i) => 100 + i * 20));
  const a = pool.slice(0, 5), b = pool.slice(5, 10);
  const passage: Passage = {
    directions: "Study the data carefully and answer the questions that follow.",
    text: `The ${kind === "table" ? "table" : `${kind} chart`} shows the number of ${sc.what} (${S} and ${T}).`,
    ...(kind === "table"
      ? { table: { head: ["", S, T], rows: sc.by.map((l, i) => [l, a[i], b[i]]) } }
      : { chart: { kind, labels: sc.by, series: [{ name: S, values: a }, { name: T, values: b }], unit: sc.what } }),
  };
  const topic = "Data interpretation";
  const sum = (v: number[]) => v.reduce((x, y) => x + y, 0);
  const [i, j, k] = rng.sample([0, 1, 2, 3, 4], 3);
  const big = [a, b].flatMap((v, s) => sc.by.map((_, x) => ({ s, x, v: v[x] })));
  const p = rng.pick(big), q = rng.pick(big.filter((o) => o.v !== p.v));
  const more = p.v > q.v, name = (o: { s: number; x: number }) => `${sc.s[o.s]} (${sc.by[o.x]})`;
  const change = round((Math.abs(p.v - q.v) / q.v) * 100);
  const ratios = new Set([ratio(a[i] + b[i], a[j] + b[j])]);
  for (const [x, y] of [[a[j] + b[j], a[i] + b[i]], [a[i], a[j]], [b[i], b[j]], [a[i] + b[j], a[j] + b[i]], [a[i] + b[i] + 20, a[j] + b[j]], [a[i] + b[i], a[j] + b[j] + 20], [a[i] + b[i] + 60, a[j] + b[j]]])
    if (ratios.size < 5) ratios.add(ratio(x, y));
  const share = round((a[k] / sum(a)) * 100);
  return [
    numeric(rng, topic, `What is the average number for ${S} across all five?`, sum(a) / 5, 12, n0, `(${a.join(" + ")}) ÷ 5 = ${sum(a)} ÷ 5 = ${sum(a) / 5}`, passage),
    mcq(rng, topic, `What is the ratio of the total (${S} and ${T} together) for ${sc.by[i]} to the total for ${sc.by[j]}?`, [...ratios], `${a[i] + b[i]} : ${a[j] + b[j]} = ${ratio(a[i] + b[i], a[j] + b[j])}`, passage),
    numeric(rng, topic, `The figure for ${name(p)} is what per cent ${more ? "more" : "less"} than that for ${name(q)}? (rounded to two decimals)`, change, 7.5, pct, `Difference = ${Math.abs(p.v - q.v)}. ${Math.abs(p.v - q.v)} ÷ ${q.v} × 100 = ${change}%`, passage),
    numeric(rng, topic, `What is the difference between the total for ${S} and the total for ${T}?`, Math.abs(sum(a) - sum(b)), 20, n0, `${S} total = ${sum(a)}, ${T} total = ${sum(b)}. Difference = ${Math.abs(sum(a) - sum(b))}`, passage),
    numeric(rng, topic, `${S} (${sc.by[k]}) is what per cent of the total for ${S}? (rounded to two decimals)`, share, 3.5, pct, `${a[k]} ÷ ${sum(a)} × 100 = ${share}%`, passage),
  ];
}

export function diPie(rng: Rng): Draft[] {
  const total = rng.pick([1200, 1600, 1800, 2000, 2400, 3000]);
  const heads = rng.pick([
    { t: "monthly spending (in ₹ thousand) of a company", l: ["Salaries", "Rent", "Marketing", "Travel", "Utilities"] },
    { t: "employees in a bank's zonal office", l: ["Credit", "Operations", "IT", "Compliance", "HR"] },
    { t: "students enrolled in five courses", l: ["Commerce", "Science", "Arts", "Law", "Design"] },
    { t: "units produced by five plants", l: ["Plant 1", "Plant 2", "Plant 3", "Plant 4", "Plant 5"] },
  ]);
  const p = rng.shuffle(rng.pick([[30, 25, 20, 15, 10], [35, 20, 18, 15, 12], [28, 24, 22, 16, 10], [32, 23, 20, 15, 10]]));
  const v = p.map((x) => (x * total) / 100), L = heads.l;
  const passage: Passage = {
    directions: "Study the pie chart and answer the questions that follow.",
    text: `The pie chart gives the percentage distribution of ${heads.t}. Total = ${total.toLocaleString("en-IN")}.`,
    chart: { kind: "pie", slices: L.map((label, i) => ({ label, percent: p[i] })), note: `Total ${total.toLocaleString("en-IN")}` },
  };
  const [a, b, c, d, e] = rng.shuffle([0, 1, 2, 3, 4]);
  const topic = "Data interpretation";
  const rs = new Set([ratio(p[a] + p[b], p[c])]);
  for (const [x, y] of [[p[c], p[a] + p[b]], [p[a], p[c]], [p[b], p[c]], [p[a] + p[c], p[b]], [p[a] + p[b] + 5, p[c]], [p[a] + p[b], p[c] + 3], [p[a] + p[b] + 7, p[c]]]) if (rs.size < 5) rs.add(ratio(x, y));
  const inc = rng.pick([10, 20, 25, 50]), after = round(v[d] * (1 + inc / 100));
  return [
    numeric(rng, topic, `What is the value for ${L[a]} and ${L[b]} together?`, round(v[a] + v[b]), 24, n0, `(${p[a]} + ${p[b]})% of ${total} = ${round(v[a] + v[b])}`, passage),
    mcq(rng, topic, `What is the ratio of ${L[a]} and ${L[b]} together to ${L[c]}?`, [...rs], `(${p[a]} + ${p[b]}) : ${p[c]} = ${ratio(p[a] + p[b], p[c])}`, passage),
    numeric(rng, topic, `What is the central angle of the sector for ${L[e]}?`, round(p[e] * 3.6), 7.2, (n) => `${n}°`, `${p[e]}% × 3.6° = ${round(p[e] * 3.6)}°`, passage),
    numeric(rng, topic, `If the value for ${L[d]} rises by ${inc}%, what is its new value?`, after, 18, n0, `${v[d]} × ${1 + inc / 100} = ${after}`, passage),
    numeric(rng, topic, `What is the average value for ${L[c]}, ${L[d]} and ${L[e]}? (rounded to two decimals)`, round((v[c] + v[d] + v[e]) / 3), 16, n0, `${round(v[c] + v[d] + v[e])} ÷ 3 = ${round((v[c] + v[d] + v[e]) / 3)}`, passage),
  ];
}

export function diCaselet(rng: Rng): Draft[] {
  const [oa, ob, oc, ab, bc, ca, all] = Array.from({ length: 7 }, (_, i) => rng.int(i < 3 ? 6 : 2, i < 3 ? 14 : 5) * 5);
  const none = rng.int(3, 9) * 5, total = oa + ob + oc + ab + bc + ca + all + none;
  const [A, B, C] = rng.pick([["UPI", "net banking", "debit cards"], ["The Hindu", "Mint", "Business Line"], ["cricket", "badminton", "chess"], ["Tamil", "Bengali", "Marathi"]]);
  const verb = A === "Tamil" ? "speak" : A === "cricket" ? "play" : A === "UPI" ? "use" : "read";
  const pA = oa + ab + ca + all;
  const passage: Passage = {
    directions: "Read the information and answer the questions that follow.",
    text: `In a survey of ${total} people, ${none} ${verb} none of the three: ${A}, ${B} and ${C}. ${all} people ${verb} all three. ${ab} ${verb} only ${A} and ${B}, ${bc} ${verb} only ${B} and ${C}, and ${ca} ${verb} only ${A} and ${C}. ${pA} people in all ${verb} ${A}, and ${oc} ${verb} only ${C}.`,
  };
  const t = "Caselet DI", two = ab + bc + ca;
  return [
    numeric(rng, t, `How many people ${verb} only ${A}?`, oa, 5, n0, `${pA} − ${ab} − ${ca} − ${all} = ${oa}`, passage),
    numeric(rng, t, `How many people ${verb} only ${B}?`, ob, 5, n0, `${total} − ${none} − (all others: ${total - none - ob}) = ${ob}`, passage),
    numeric(rng, t, `How many people ${verb} exactly two of the three?`, two, 5, n0, `${ab} + ${bc} + ${ca} = ${two}`, passage),
    numeric(rng, t, `How many people in all ${verb} ${B}?`, ob + ab + bc + all, 10, n0, `Only ${B} ${ob} + ${ab} + ${bc} + ${all} = ${ob + ab + bc + all}`, passage),
    numeric(rng, t, `People who ${verb} at least two of the three are what per cent of everyone surveyed? (rounded to two decimals)`, round(((two + all) / total) * 100), 4.5, pct, `(${two} + ${all}) ÷ ${total} × 100 = ${round(((two + all) / total) * 100)}%`, passage),
  ];
}

/* ---------- Data sufficiency ---------- */

export function sufficiency(rng: Rng): Draft[] {
  const OPTS = [
    "Statement I alone is sufficient, but statement II alone is not",
    "Statement II alone is sufficient, but statement I alone is not",
    "Either statement alone is sufficient",
    "Neither statement is sufficient, even together",
    "Both statements together are needed",
  ];
  const [A, B] = rng.sample(NAMES, 2);
  const k = rng.int(4, 9), cp = rng.int(5, 15) * 100, r = rng.pick([8, 10, 12]), s = rng.pick([54, 72, 90]), n = rng.int(12, 40);
  const q = (ask: string, i: string, ii: string, ans: number, why: string) =>
    fixed("Data sufficiency", `Decide whether the statements are sufficient to answer the question.\n${ask}\nI. ${i}\nII. ${ii}`, OPTS, ans, why);
  return rng.shuffle([
    q(`What is ${A}'s present age?`, `The ages of ${A} and ${B} are in the ratio 4 : 5.`, `${B} is ${k} years older than ${A}.`, 4, `The ratio gives one part of difference, and II gives its size (${k}). Both are needed: ${A} = ${4 * k} years.`),
    q("What is the profit percentage on the article?", `It was sold at 5/4 of its cost price.`, `Its selling price was ${inr(cp)}.`, 0, "I gives a 25% profit directly. II says nothing about cost."),
    q(`What is the rate of simple interest per annum?`, `The sum was lent for 3 years.`, `The sum amounts to ${100 + 5 * r}% of itself in 5 years.`, 1, `II gives interest of ${5 * r}% in 5 years, so ${r}% a year. I gives only the time.`),
    q("What is the length of the train?", `It crosses a pole in 10 seconds while running at ${s} km/h.`, `Running at ${s} km/h, it crosses a platform twice its own length in 30 seconds.`, 2, `Each gives length = ${(s * 5) / 18} × 10 = ${(s * 50) / 18} m on its own.`),
    q(`How many girls are in the class?`, `There are ${n} boys in the class.`, "The average marks of the girls are higher than those of the boys.", 3, "Neither statement gives the total or the number of girls."),
  ]);
}
