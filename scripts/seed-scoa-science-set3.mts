// SCOA「常識(理科)」向け、ユーザー提供の理科問題（追加16問: 物理4・化学4・生物4・地学4）を
// 取り込むスクリプト。
// 元データ: C:\Users\Keisuke Fukui\Downloads\SCOA理科練習問題16問_第3弾.md
// 計算問題は選択肢が1行にまとめて記載されている点、解答欄が「【解答】イ．40km/h」のように
// 記号＋本文の場合がある点が社会問題集と異なるため、専用にパースする。
// 元データは正解がイ（2番目）に偏っていたため、出題時の偏りを避けるためスクリプト側で選択肢を
// シャッフルする（解説文に選択肢記号への言及は無いため、シャッフル後の解説文修正は不要）。
//
// 実行: node scripts/seed-scoa-science-set3.mts
// → scripts/seed_scoa_science_set3.json を生成（このjsonファイル自体はコミットしない）。

import { readFileSync, writeFileSync } from "node:fs";

const SRC_PATH = "C:\\Users\\Keisuke Fukui\\Downloads\\SCOA理科練習問題16問_第3弾.md";
const CATEGORY = "scoa_common_sense";
const SUB_CATEGORY = "理科";
const LETTERS = ["ア", "イ", "ウ", "エ", "オ"];

type ParsedQuestion = {
  label: string;
  number: string;
  questionText: string;
  choices: string[];
  correctIndex: number;
  explanation: string;
};

function parseSections(raw: string) {
  const sectionRe = /^## 【(.+?)】$/gm;
  return [...raw.matchAll(sectionRe)].map((m) => ({ index: m.index!, label: m[1].trim() }));
}

function splitChoices(questionPart: string, label: string, number: string): string[] {
  const firstLetterIdx = questionPart.search(/ア．/);
  if (firstLetterIdx === -1) throw new Error(`no choices found for ${label} ${number}`);
  const choiceText = questionPart.slice(firstLetterIdx).trim();
  const lines = choiceText.split("\n").map((l) => l.trim()).filter(Boolean);

  let raw: string[];
  if (lines.length === 5) {
    raw = lines;
  } else if (lines.length === 1) {
    // 全角スペース区切りで1行にまとまっているケース（計算問題）。
    raw = lines[0].split(/(?=[アイウエオ]．)/).map((s) => s.trim()).filter(Boolean);
  } else {
    throw new Error(`unexpected choice line count (${lines.length}) for ${label} ${number}`);
  }
  if (raw.length !== 5) {
    throw new Error(`expected 5 choices for ${label} ${number}, got ${raw.length}`);
  }
  return raw.map((l) => l.replace(/^[アイウエオ]．\s*/, "").trim());
}

function parseBlocks(raw: string): ParsedQuestion[] {
  const sections = parseSections(raw);
  const headingRe = /^### (問\d+)(?:\(計算\))?$/gm;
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
    if (detailsIndex === -1) throw new Error(`<details> not found for ${section.label} ${number}`);
    const questionPart = body.slice(0, detailsIndex);

    const firstLetterIdx = questionPart.search(/ア．/);
    const headingLineEnd = questionPart.indexOf("\n");
    const stem = questionPart.slice(headingLineEnd + 1, firstLetterIdx).trim();
    const choices = splitChoices(questionPart, section.label, number);

    // 「【解答】イ．40km/h」のように記号の後に本文が続く場合があるため、先頭の記号のみを取る。
    const answerMatch = body.match(/【解答】([アイウエオ])/);
    if (!answerMatch) throw new Error(`answer not found for ${section.label} ${number}`);
    const correctIndex = LETTERS.indexOf(answerMatch[1]);

    const explanationMatch = body.match(/【解説】([\s\S]*?)<\/details>/);
    if (!explanationMatch) throw new Error(`explanation not found for ${section.label} ${number}`);
    const explanation = explanationMatch[1].trim();

    results.push({ label: section.label, number, questionText: stem, choices, correctIndex, explanation });
  }
  return results;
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
  if (questions.length !== 16) {
    throw new Error(`Expected 16 questions, got ${questions.length}`);
  }

  const payload = questions.map((q) => {
    const indexed = q.choices.map((text, i) => ({ text, isCorrect: i === q.correctIndex }));
    const shuffled = shuffle(indexed);
    const correctAnswer = shuffled.findIndex((c) => c.isCorrect);
    if (correctAnswer === -1) throw new Error(`could not resolve correct answer for ${q.label} ${q.number}`);

    return {
      category: CATEGORY,
      subCategory: SUB_CATEGORY,
      title: null,
      questionText: q.questionText,
      options: shuffled.map((c) => c.text),
      correctAnswer,
      explanation: [q.explanation],
      difficulty: 3,
      status: "published",
      originalityNote: `ユーザー提供のオリジナル問題（SCOA常識分野: 理科・${q.label}）`,
    };
  });

  writeFileSync(
    new URL("./seed_scoa_science_set3.json", import.meta.url),
    JSON.stringify({ questions: payload })
  );
  console.log(`Generated payload for ${payload.length} questions.`);
  const byLabel: Record<string, number> = {};
  questions.forEach((q) => (byLabel[q.label] = (byLabel[q.label] ?? 0) + 1));
  console.log("By label:", byLabel);
}

main();
