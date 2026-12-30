// CABの「暗算」練習問題として、ユーザー提供のSPI風四則計算問題200問(2ファイル×100問)を
// D1に投入するための一度きりのスクリプト。category="cab_ability" / sub_category="暗算"
// （src/data/practiceUnits.tsのCAB_PRACTICE_UNIT_GROUPSと一致させる）。
// 選択肢は必ずシャッフルしてから投入する（question-bankスキルの既存ルール）。
// 各問の正解を実際に計算して検算し、ズレがあれば投入前に検出する。
import { readFileSync, writeFileSync } from "node:fs";

const SOURCES = [
  "C:/Users/Keisuke Fukui/Downloads/spi_calculation_100.md",
  "C:/Users/Keisuke Fukui/Downloads/spi_calculation_100_vol2.md",
];

type ParsedQuestion = { expr: string; options: string[]; correctLabel: string };

function parseFile(path: string): ParsedQuestion[] {
  const text = readFileSync(path, "utf8");
  const qBlockPattern = /\*\*（(\d+)）\*\*\s*(.+?)=\s*\n([A-E]\..*)/g;
  const questions = new Map<number, { expr: string; options: string[] }>();
  for (const m of text.matchAll(qBlockPattern)) {
    const num = Number(m[1]);
    const expr = m[2].trim();
    const optionLine = m[3];
    const options = [...optionLine.matchAll(/[A-E]\.\s*([^\s　]+)/g)].map((om) => om[1]);
    if (options.length !== 5) {
      throw new Error(`${path} 問${num}: 選択肢が5つではありません (${options.length}件): ${optionLine}`);
    }
    questions.set(num, { expr, options });
  }

  const answerSectionMatch = text.match(/## 解答[\s\S]*/);
  if (!answerSectionMatch) throw new Error(`${path}: 解答セクションが見つかりません`);
  const answerPattern = /（(\d+)）(A|B|C|D|E)/g;
  const answers = new Map<number, string>();
  for (const m of answerSectionMatch[0].matchAll(answerPattern)) {
    answers.set(Number(m[1]), m[2]);
  }

  const result: ParsedQuestion[] = [];
  for (const [num, q] of questions) {
    const label = answers.get(num);
    if (!label) throw new Error(`${path} 問${num}: 解答が見つかりません`);
    result.push({ expr: q.expr, options: q.options, correctLabel: label });
  }
  if (result.length !== 100) {
    throw new Error(`${path}: 100問のはずが${result.length}問しかパースできませんでした`);
  }
  return result;
}

function evaluateExpr(expr: string): number {
  if (!/^[0-9+\-×÷.]+$/.test(expr)) {
    throw new Error(`不正な文字を含む式: ${expr}`);
  }
  const jsExpr = expr.replace(/×/g, "*").replace(/÷/g, "/");
  // eslint-disable-next-line no-new-func
  const value = Function(`"use strict"; return (${jsExpr});`)() as number;
  return Math.round(value * 100) / 100;
}

function formatNumber(n: number): string {
  // 小数第2位までのみ許容し、末尾の.00等は付けない（元データの表記に合わせる）
  return Number.isInteger(n) ? String(n) : String(n);
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const LABELS = ["A", "B", "C", "D", "E"];

const allQuestions = SOURCES.flatMap(parseFile);
console.log(`パース完了: ${allQuestions.length}問`);

let mismatches = 0;
const rows: { question_text: string; options: string[]; correct_answer: number; explanation: string[] }[] = [];

for (const q of allQuestions) {
  const correctIndex = LABELS.indexOf(q.correctLabel);
  const correctValueStr = q.options[correctIndex];
  const correctValueNum = Number(correctValueStr);
  const computed = evaluateExpr(q.expr);
  if (Math.abs(computed - correctValueNum) > 0.001) {
    mismatches++;
    console.log(
      `[検算NG] "${q.expr}=" 正解表記=${correctValueStr}(${q.correctLabel}) 実計算=${formatNumber(computed)}`
    );
    continue;
  }

  const shuffled = shuffle(q.options);
  const newCorrectIndex = shuffled.indexOf(correctValueStr);

  rows.push({
    question_text: `${q.expr}=`,
    options: shuffled,
    correct_answer: newCorrectIndex,
    explanation: [`${q.expr}=${correctValueStr}`],
  });
}

console.log(`検算NG: ${mismatches}件`);
console.log(`投入対象: ${rows.length}問`);

if (mismatches > 0) {
  console.error("検算に失敗した問題があるため投入を中止します。上記のログを確認してください。");
  process.exit(1);
}

function sqlEscape(s: string): string {
  return s.replace(/'/g, "''");
}

const lines = rows.map((r) => {
  const optionsJson = JSON.stringify(r.options);
  const explanationJson = JSON.stringify(r.explanation);
  return `INSERT INTO questions (category, sub_category, question_text, options, correct_answer, explanation, difficulty, status, originality_note, is_mock_only) VALUES ('cab_ability', '暗算', '${sqlEscape(
    r.question_text
  )}', '${sqlEscape(optionsJson)}', ${r.correct_answer}, '${sqlEscape(
    explanationJson
  )}', 2, 'published', 'ユーザー提供のSPI風計算問題(暗算)200問。市販教材・書籍からの引用なし。', 0);`;
});

writeFileSync("scripts/cab-calculation-seed.sql", lines.join("\n") + "\n", "utf8");
console.log(`SQL生成完了: scripts/cab-calculation-seed.sql (${lines.length}件)`);
