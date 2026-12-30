// SCOA「数理/方程式・不等式」向け、ユーザー提供の方程式・不等式問題（追加30問:
// 一次方程式8・連立方程式8・一次不等式7・二次不等式7…実際は8）を取り込むスクリプト。
// 元データ: C:\Users\Keisuke Fukui\Downloads\SCOA_equations_inequalities_30.md
//
// 【重要】元データは記述式（自由記述で答えを書く形式）で、選択肢が存在しない。このアプリの
// questionsテーブルは選択式（options 2〜5件＋correctAnswer）を前提とした設計のため、
// このスクリプトが各問題の正解値から「よくある計算ミス」パターンに基づく妥当な誤答選択肢を
// 4つ機械的に生成し、5択問題として登録する（不正解の選択肢を捏造するのではなく、実際に
// 生徒が陥りやすい典型的な誤り――符号の付け忘れ、不等号の向きの反転忘れ、二次不等式の
// 「解の内側／外側」の取り違え等――を再現する方式にした）。
//
// 実行: node scripts/seed-scoa-math-equations-set1.mts
// → scripts/seed_scoa_math_equations_set1.json を生成（このjsonファイル自体はコミットしない）。

import { readFileSync, writeFileSync } from "node:fs";

const SRC_PATH = "C:\\Users\\Keisuke Fukui\\Downloads\\SCOA_equations_inequalities_30.md";
const CATEGORY = "scoa_math";
const SUB_CATEGORY = "方程式・不等式";
const ORIGINALITY_NOTE = "ユーザー提供のオリジナル問題（SCOA数理分野: 方程式・不等式）";

const MINUS = "－";

function fmt(n: number): string {
  return n < 0 ? `${MINUS}${Math.abs(n)}` : `${n}`;
}

function parseSignedInt(s: string): number {
  const t = s.trim();
  if (t.startsWith(MINUS)) return -Number(t.slice(MINUS.length));
  if (t.startsWith("-")) return -Number(t.slice(1));
  return Number(t);
}

type ParsedQuestion = {
  number: string;
  section: string;
  questionText: string;
  answerRaw: string;
  explanation: string;
};

function parseSections(raw: string) {
  const sectionRe = /^## (.+)$/gm;
  return [...raw.matchAll(sectionRe)].map((m) => ({ index: m.index!, label: m[1].trim() }));
}

function parseBlocks(raw: string): ParsedQuestion[] {
  const sections = parseSections(raw);
  const headingRe = /^### (問\d+)$/gm;
  const matches = [...raw.matchAll(headingRe)];
  const results: ParsedQuestion[] = [];

  for (let i = 0; i < matches.length; i++) {
    const start = matches[i].index!;
    const end = i + 1 < matches.length ? matches[i + 1].index! : raw.length;
    const number = matches[i][1].trim();
    const body = raw.slice(start, end);

    let section = sections[0];
    for (const s of sections) {
      if (s.index <= start) section = s;
      else break;
    }

    const detailsIndex = body.indexOf("<details>");
    if (detailsIndex === -1) throw new Error(`<details> not found for ${number}`);
    const questionText = body
      .slice(body.indexOf("\n", body.indexOf(number)) + 1, detailsIndex)
      .trim();

    const answerMatch = body.match(/【解答】([^\n]+)/);
    if (!answerMatch) throw new Error(`answer not found for ${number}`);
    const answerRaw = answerMatch[1].trim();

    const explanationMatch = body.match(/【解説】([\s\S]*?)<\/details>/);
    if (!explanationMatch) throw new Error(`explanation not found for ${number}`);
    const explanation = explanationMatch[1].trim();

    results.push({ number, section: section.label, questionText, answerRaw, explanation });
  }
  return results;
}

// --- 種類ごとの誤答選択肢生成 ---

function distractorsLinearEquation(answerRaw: string): { correct: string; wrongs: string[] } {
  const m = answerRaw.match(/^X＝(.+)$/);
  if (!m) throw new Error(`bad linear equation answer: ${answerRaw}`);
  const n = parseSignedInt(m[1]);
  const candidates = [n + 1, n - 1, n + 2, n - 2, -n, n * 2].filter((v) => v !== n);
  const uniq = [...new Set(candidates)].slice(0, 4);
  while (uniq.length < 4) uniq.push(n + 10 + uniq.length); // 保険（理論上到達しない）
  return { correct: `X＝${fmt(n)}`, wrongs: uniq.map((v) => `X＝${fmt(v)}`) };
}

function distractorsSystemEquation(answerRaw: string): { correct: string; wrongs: string[] } {
  const m = answerRaw.match(/^X＝(.+?),\s*Y＝(.+)$/);
  if (!m) throw new Error(`bad system equation answer: ${answerRaw}`);
  const x = parseSignedInt(m[1]);
  const y = parseSignedInt(m[2]);
  const fmtPair = (a: number, b: number) => `X＝${fmt(a)}, Y＝${fmt(b)}`;
  const candidates: [number, number][] = [
    [y, x],
    [-x, y],
    [x, -y],
    [-x, -y],
    [x + 1, y],
    [x, y + 1],
  ].filter(([a, b]) => !(a === x && b === y));
  const seen = new Set<string>();
  const uniq: [number, number][] = [];
  for (const c of candidates) {
    const key = `${c[0]},${c[1]}`;
    if (!seen.has(key)) {
      seen.add(key);
      uniq.push(c);
    }
  }
  return { correct: fmtPair(x, y), wrongs: uniq.slice(0, 4).map(([a, b]) => fmtPair(a, b)) };
}

const OPPOSITE_DIR: Record<string, string> = { "＞": "＜", "＜": "＞", "≧": "≦", "≦": "≧" };

function distractorsLinearInequality(answerRaw: string): { correct: string; wrongs: string[] } {
  const m = answerRaw.match(/^X\s*([＞≧＜≦])\s*(.+)$/);
  if (!m) throw new Error(`bad linear inequality answer: ${answerRaw}`);
  const dir = m[1];
  const n = parseSignedInt(m[2]);
  const oppositeDir = OPPOSITE_DIR[dir];
  const fmtIneq = (d: string, v: number) => `X ${d} ${fmt(v)}`;
  const candidates: [string, number][] = [
    [oppositeDir, n],
    [dir, n + 2],
    [dir, n - 2],
    [oppositeDir, n + 2],
  ];
  return { correct: fmtIneq(dir, n), wrongs: candidates.map(([d, v]) => fmtIneq(d, v)) };
}

function distractorsQuadraticInequality(answerRaw: string): { correct: string; wrongs: string[] } {
  const strictBetween = answerRaw.match(/^(.+?)\s*([≦＜])\s*X\s*([≦＜])\s*(.+)$/);
  const outside = answerRaw.match(/^X\s*([≦＜])\s*(.+?)、または\s*X\s*([≧＞])\s*(.+)$/);

  const fmtBetween = (a: number, b: number, strict: boolean) =>
    strict ? `${fmt(a)} ＜ X ＜ ${fmt(b)}` : `${fmt(a)} ≦ X ≦ ${fmt(b)}`;
  const fmtOutside = (a: number, b: number, strict: boolean) =>
    strict ? `X ＜ ${fmt(a)}、または X ＞ ${fmt(b)}` : `X ≦ ${fmt(a)}、または X ≧ ${fmt(b)}`;

  let a: number, b: number, strict: boolean, isBetween: boolean;
  if (strictBetween) {
    a = parseSignedInt(strictBetween[1]);
    b = parseSignedInt(strictBetween[4]);
    strict = strictBetween[2] === "＜";
    isBetween = true;
  } else if (outside) {
    a = parseSignedInt(outside[2]);
    b = parseSignedInt(outside[4]);
    strict = outside[1] === "＜";
    isBetween = false;
  } else {
    throw new Error(`bad quadratic inequality answer: ${answerRaw}`);
  }

  const build = (x: number, y: number, between: boolean) =>
    between ? fmtBetween(x, y, strict) : fmtOutside(x, y, strict);

  const correct = build(a, b, isBetween);
  const wrongsRaw = [
    build(a, b, !isBetween), // 内側／外側の取り違え（同じ根）
    build(a - 1, b, isBetween), // 左の根の計算ミス
    build(a, b + 1, isBetween), // 右の根の計算ミス
    build(a - 1, b + 1, !isBetween), // 取り違え＋根のずれ
  ];
  const seen = new Set([correct]);
  const wrongs: string[] = [];
  for (const w of wrongsRaw) {
    if (!seen.has(w)) {
      seen.add(w);
      wrongs.push(w);
    }
  }
  let bump = 1;
  while (wrongs.length < 4) {
    const w = build(a - 1 - bump, b + bump, isBetween);
    if (!seen.has(w)) {
      seen.add(w);
      wrongs.push(w);
    }
    bump++;
  }
  return { correct, wrongs: wrongs.slice(0, 4) };
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function main() {
  const raw = readFileSync(SRC_PATH, "utf8");
  const questions = parseBlocks(raw);
  console.log(`Parsed ${questions.length} questions.`);
  if (questions.length !== 30) {
    throw new Error(`Expected 30 questions, got ${questions.length}`);
  }

  const payload = questions.map((q) => {
    let result: { correct: string; wrongs: string[] };
    if (q.section.includes("一次方程式")) result = distractorsLinearEquation(q.answerRaw);
    else if (q.section.includes("連立方程式")) result = distractorsSystemEquation(q.answerRaw);
    else if (q.section.includes("一次不等式")) result = distractorsLinearInequality(q.answerRaw);
    else if (q.section.includes("二次不等式")) result = distractorsQuadraticInequality(q.answerRaw);
    else throw new Error(`unknown section for ${q.number}: ${q.section}`);

    const allOptions = [{ text: result.correct, isCorrect: true }, ...result.wrongs.map((w) => ({ text: w, isCorrect: false }))];
    const uniqueTexts = new Set(allOptions.map((o) => o.text));
    if (uniqueTexts.size !== allOptions.length) {
      throw new Error(`duplicate options generated for ${q.number}: ${JSON.stringify(allOptions)}`);
    }
    const shuffled = shuffle(allOptions);
    const correctAnswer = shuffled.findIndex((o) => o.isCorrect);

    return {
      category: CATEGORY,
      subCategory: SUB_CATEGORY,
      title: null,
      questionText: q.questionText,
      options: shuffled.map((o) => o.text),
      correctAnswer,
      explanation: [q.explanation],
      difficulty: 4,
      status: "published",
      originalityNote: ORIGINALITY_NOTE,
    };
  });

  writeFileSync(
    new URL("./seed_scoa_math_equations_set1.json", import.meta.url),
    JSON.stringify({ questions: payload })
  );
  console.log(`Generated payload for ${payload.length} questions.`);
}

main();
