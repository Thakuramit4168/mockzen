/** Turns rows copied from Excel or Google Sheets, or a CSV file, into questions. */
import { newKey, questionProblem } from "./mock";
import type { Question } from "./types";

export const COLUMNS = ["Question", "Option A", "Option B", "Option C", "Option D", "Option E", "Answer", "Solution", "Topic", "Passage"];

/** RFC 4180 cells; tabs when the text came from a spreadsheet, commas from a CSV file. */
export function parseRows(input: string): string[][] {
  const src = input.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  const first = src.slice(0, src.indexOf("\n") < 0 ? undefined : src.indexOf("\n"));
  const sep = first.includes("\t") ? "\t" : (first.match(/;/g)?.length ?? 0) > (first.match(/,/g)?.length ?? 0) ? ";" : ",";
  const rows: string[][] = [];
  let row: string[] = [], cell = "", quoted = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (src[i + 1] === '"') cell += src[++i];
      else quoted = false;
    } else if (c === '"' && !cell) quoted = true;
    else if (c === sep || c === "\n") {
      row.push(cell.trim());
      cell = "";
      if (c === "\n") {
        rows.push(row);
        row = [];
      }
    } else cell += c;
  }
  rows.push([...row, cell.trim()]);
  return rows.filter((r) => r.some(Boolean));
}

export function importQuestions(input: string): { questions: Question[]; errors: string[] } {
  const rows = parseRows(input), questions: Question[] = [], errors: string[] = [];
  if (!rows.length) return { questions, errors };
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z]/g, "");
  const names = COLUMNS.map(norm), head = rows[0].map(norm);
  const hasHead = head.includes("question") && head.includes("answer");
  // Columns may come in any order when the first row names them.
  const at = names.map((n, i) => (hasHead ? head.findIndex((h) => h === n || (n.startsWith("option") && h === n.slice(6))) : i));
  rows.slice(hasHead ? 1 : 0).forEach((r, i) => {
    const line = i + (hasHead ? 2 : 1), get = (c: number) => (at[c] < 0 ? "" : (r[at[c]] ?? ""));
    const slots = [1, 2, 3, 4, 5].map(get), given = get(6);
    const letter = given.replace(/^option\s*/i, "").replace(/[().\s]/g, "");
    let slot = slots.findIndex((o) => o !== "" && o === given);
    if (slot < 0 && /^[a-e]$/i.test(letter)) slot = letter.toLowerCase().charCodeAt(0) - 97;
    if (slot < 0 && /^[1-5]$/.test(letter)) slot = +letter - 1;
    const filled = slots.map((o, k) => [o, k] as const).filter(([o]) => o);
    const q: Question = {
      id: newKey(), prompt: get(0), options: filled.map(([o]) => o), answer: filled.findIndex(([, k]) => k === slot),
      solution: get(7), topic: get(8).slice(0, 80),
      ...(get(9) && { passage: { directions: "Read the following and answer the questions.", text: get(9) } }),
    };
    const bad = q.options.length < 2 ? "it needs at least two options" : slot < 0 ? `the answer "${given}" is not A to E, 1 to 5 or the text of an option` : questionProblem(q);
    if (bad) errors.push(`Row ${line}: ${bad}`);
    else questions.push(q);
  });
  return { questions, errors };
}
