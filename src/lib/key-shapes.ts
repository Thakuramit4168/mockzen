/** Arrangements of the numbered keys. Every shape is centred on the origin, with key faces pointing along +z. */
export type Shape =
  | { kind: "palette" }
  | { kind: "stacks"; parts: number[]; onViolet?: boolean }
  /** One key per mark. `lost` marks were taken back by wrong answers; `cut` is the mark to reach. */
  | { kind: "wall"; score: number; lost: number; cut: number | null }
  | { kind: "sphere" }
  | { kind: "code"; text: string };

export const INK = "#1d1046", SUN = "#ffb627", GREEN = "#1fb36c", CORAL = "#ff5b45", WHITE = "#ffffff", VIOLET = "#7b34ff", LILAC = "#cdb8ff";
/** One colour for each section of a paper, in order. */
export const STACK_COLORS = [VIOLET, WHITE, CORAL, INK, GREEN];

export interface Layout {
  /** x, y, z for each key. */
  at: Float32Array;
  /** Euler x, y, z for each key. */
  turn: Float32Array;
  color: string[];
  /** Colour of the number. */
  ink: string[];
  /** Tilt of the whole arrangement. */
  tilt: [x: number, y: number, z: number];
  /** Half the width and height that must stay visible. */
  size: [w: number, h: number];
  spins?: boolean;
  /** Hides the numbers, so the keys read as letters. */
  bare?: boolean;
}

// Five rows per letter. The letters a code can never contain (I, L, O, 0 and 1) are left out.
const FONT: Record<string, string> = {
  A: "010 101 111 101 101", B: "110 101 110 101 110", C: "011 100 100 100 011", D: "110 101 101 101 110", E: "111 100 110 100 111", F: "111 100 110 100 100",
  G: "011 100 101 101 011", H: "101 101 111 101 101", J: "001 001 001 101 010", K: "101 101 110 101 101", M: "10001 11011 10101 10001 10001", N: "1001 1101 1011 1001 1001",
  P: "110 101 110 100 100", Q: "0110 1001 1001 1011 0111", R: "110 101 110 101 101", S: "011 100 010 001 110", T: "111 010 010 010 010", U: "101 101 101 101 111",
  V: "101 101 101 101 010", W: "10001 10001 10101 11011 10001", X: "101 101 010 101 101", Y: "101 101 010 010 010", Z: "111 001 010 100 111",
  2: "110 001 010 100 111", 3: "110 001 010 001 110", 4: "101 101 111 001 001", 5: "111 100 110 001 110", 6: "011 100 111 101 111", 7: "111 001 010 010 010", 8: "111 101 111 101 111", 9: "111 101 111 001 110",
};

export const PALETTE_START = (i: number) => (i >= 46 ? WHITE : [3, 11, 19, 24, 38, 41].includes(i) ? CORAL : [7, 15, 30, 33].includes(i) ? SUN : GREEN);

export function layout(shape: Shape, n: number, wide: boolean): Layout {
  const at = new Float32Array(n * 3), turn = new Float32Array(n * 3), color = Array<string>(n).fill(WHITE);
  const put = (i: number, x: number, y: number, z: number) => at.set([x, y, z], i * 3);
  let ink: string[] | undefined, tilt: Layout["tilt"] = [0, 0, 0], size: Layout["size"] = [5, 5], spins = false, bare = false;

  if (shape.kind === "palette") {
    for (let i = 0; i < n; i++) {
      put(i, (i % 10) - 4.5, 4.5 - Math.floor(i / 10), 0);
      color[i] = PALETTE_START(i);
    }
    tilt = [-0.72, 0.2, 0.34];
    size = [6.9, 5.6];
  } else if (shape.kind === "stacks") {
    const sum = shape.parts.reduce((a, b) => a + b, 0), gap = 2.7;
    let i = 0, top = 0, run = 0;
    shape.parts.forEach((p, s) => {
      run += p;
      const end = Math.round((run / sum) * n), x = (s - (shape.parts.length - 1) / 2) * gap;
      for (let k = 0; i < end; i++, k++) {
        const layer = Math.floor(k / 4);
        put(i, x + (k % 2) * 0.92 - 0.46, layer * 0.46, Math.floor((k % 4) / 2) * 0.92 - 0.46);
        turn[i * 3] = -Math.PI / 2;
        color[i] = s === 0 && shape.onViolet ? SUN : STACK_COLORS[s % STACK_COLORS.length];
        top = Math.max(top, layer * 0.46);
      }
    });
    for (let k = 0; k < n; k++) at[k * 3 + 1] -= top / 2;
    tilt = [0.42, -0.5, 0];
    size = [(shape.parts.length * gap) / 2 + 0.5, top / 2 + 1.5];
  } else if (shape.kind === "wall") {
    const pass = shape.cut === null || shape.score >= shape.cut, goal = shape.cut === null ? -1 : Math.ceil(shape.cut) - 1;
    for (let i = 0; i < n; i++) {
      put(i, (i % 10) - 4.5, Math.floor(i / 10) - 4.5, 0);
      const lit = i < Math.ceil(shape.score), lost = !lit && i < Math.ceil(shape.score + shape.lost);
      color[i] = i === goal ? (pass ? GREEN : SUN) : lit ? GREEN : lost ? CORAL : "#5b4a94";
      at[i * 3 + 2] = i === goal ? 1.5 : lit ? 0.35 : 0;
    }
    ink = color.map((c) => (c === "#5b4a94" ? "#b9a9ea" : c === SUN ? INK : WHITE));
    tilt = [0.06, -0.5, 0.03];
    size = [5.6, 5.9];
  } else if (shape.kind === "sphere") {
    const r = 3.9, golden = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < n; i++) {
      const y = 1 - ((i + 0.5) / n) * 2, ring = Math.sqrt(1 - y * y), a = i * golden;
      put(i, Math.sin(a) * ring * r, y * r, Math.cos(a) * ring * r);
      turn.set([-Math.asin(y), a, 0], i * 3);
      color[i] = i % 7 === 0 ? SUN : i % 3 === 0 ? WHITE : VIOLET;
    }
    tilt = [0.2, 0, 0.12];
    size = [4.5, 4.5];
    spins = true;
  } else {
    const chars = [...shape.text.toUpperCase()].filter((c) => FONT[c]), lines = wide ? [chars] : [chars.slice(0, 3), chars.slice(3)].filter((l) => l.length);
    const spots: [number, number, number][] = [];
    let half = 0;
    lines.forEach((line, l) => {
      const glyphs = line.map((c) => FONT[c].split(" ")), width = glyphs.reduce((w, g) => w + g[0].length + 1, -1);
      let x = -(width - 1) / 2;
      half = Math.max(half, width / 2);
      glyphs.forEach((g, k) => {
        g.forEach((row, y) => [...row].forEach((bit, dx) => bit === "1" && spots.push([x + dx, (lines.length - 1) * 3 - l * 6 + 2 - y, k])));
        x += g[0].length + 1;
      });
    });
    const base = -(lines.length - 1) * 3 - 2, shelf = Math.ceil(half * 2) + 1;
    for (let i = 0; i < n; i++) {
      const s = spots[i];
      if (s) {
        put(i, s[0], s[1], 0.3);
        color[i] = WHITE;
      } else {
        // The keys left over become the shelf that the code stands on.
        const k = i - spots.length, row = Math.floor(k / shelf), count = Math.min(shelf, n - spots.length - row * shelf);
        put(i, (k % shelf) - (count - 1) / 2, base - 0.95, 1 - row);
        turn[i * 3] = -Math.PI / 2;
        color[i] = SUN;
      }
    }
    bare = true;
    tilt = [0.2, -0.24, 0];
    size = [half * 1.12 + 1.2, lines.length * 3 + 1];
  }
  return { at, turn, color, ink: ink ?? color.map((c) => (c === WHITE || c === SUN ? "#3a2580" : WHITE)), tilt, size, spins, bare };
}
