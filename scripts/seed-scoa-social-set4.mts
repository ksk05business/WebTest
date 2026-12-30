// SCOA「常識(社会)」向け、ユーザー提供の社会問題（追加3問: 地理1・歴史1・経済1）を取り込むスクリプト。
// 元データ: C:\Users\Keisuke Fukui\Downloads\SCOA社会追加問題3問.md
// 見出し行に「### 問1(地理)」のように分野が直接埋め込まれている点が、過去に投入した
// SCOA社会問題集（## 【分野】見出しを使う形式）と異なる。
// 元データは3問中2問が正解イだったが件数が少なく偏りの実害が薄いため、他のSCOA問題集との
// 一貫性のためスクリプト側で選択肢をシャッフルする。
//
// 実行: node scripts/seed-scoa-social-set4.mts
// → scripts/seed_scoa_social_set4.json を生成（このjsonファイル自体はコミットしない）。

import { readFileSync, writeFileSync } from "node:fs";

const SRC_PATH = "C:\\Users\\Keisuke Fukui\\Downloads\\SCOA社会追加問題3問.md";
const CATEGORY = "scoa_common_sense";
const SUB_CATEGORY = "社会";
const LETTERS = ["ア", "イ", "ウ", "エ", "オ"];

type ParsedQuestion = {
  number: string;
  label: string;
  questionText: string;
  choices: string[];
  correctIndex: number;
  explanation: string;
};

function splitChoices(block: string, label: string, number: string): string[] {
  const firstLetterIdx = block.search(/ア．/);
  if (firstLetterIdx === -1) throw new Error(`no choices found for ${label} ${number}`);
  const choiceText = block.slice(firstLetterIdx).trim();
  const lines = choiceText.split("\n").map((l) => l.trim()).filter(Boolean);
  if (lines.length !== 5) {
    throw new Error(`expected 5 choices for ${label} ${number}, got ${lines.length}`);
  }
  return lines.map((l) => l.replace(/^[アイウエオ]．\s*/, "").trim());
}

function parseBlocks(raw: string): ParsedQuestion[] {
  const headingRe = /^### (問\d+)\((.+?)\)$/gm;
  const matches = [...raw.matchAll(headingRe)];
  const results: ParsedQuestion[] = [];

  for (let i = 0; i < matches.length; i++) {
    const start = matches[i].index!;
    const end = i + 1 < matches.length ? matches[i + 1].index! : raw.length;
    const number = matches[i][1].trim();
    const label = matches[i][2].trim();
    const body = raw.slice(start, end);

    const detailsIndex = body.indexOf("<details>");
    if (detailsIndex === -1) throw new Error(`<details> not found for ${label} ${number}`);
    const questionPart = body.slice(0, detailsIndex);

    const firstLetterIdx = questionPart.search(/ア．/);
    const stem = questionPart.slice(questionPart.indexOf("\n") + 1, firstLetterIdx).trim();
    const choices = splitChoices(questionPart, label, number);

    const answerMatch = body.match(/【解答】([アイウエオ])/);
    if (!answerMatch) throw new Error(`answer not found for ${label} ${number}`);
    const correctIndex = LETTERS.indexOf(answerMatch[1]);

    const explanationMatch = body.match(/【解説】([\s\S]*?)<\/details>/);
    if (!explanationMatch) throw new Error(`explanation not found for ${label} ${number}`);
    const explanation = explanationMatch[1].trim();

    results.push({ number, label, questionText: stem, choices, correctIndex, explanation });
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
  if (questions.length !== 3) {
    throw new Error(`Expected 3 questions, got ${questions.length}`);
  }

  const payload = questions.map((q) => {
    const indexed = q.choices.map((text, i) => ({ text, isCorrect: i === q.correctIndex }));
    const shuffled = shuffle(indexed);
    const correctAnswer = shuffled.findIndex((c) => c.isCorrect);
    if (correctAnswer === -1) throw new Error(`could not resolve correct answer for ${q.number}`);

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
      originalityNote: `ユーザー提供のオリジナル問題（SCOA常識分野: 社会・${q.label}）`,
    };
  });

  writeFileSync(
    new URL("./seed_scoa_social_set4.json", import.meta.url),
    JSON.stringify({ questions: payload })
  );
  console.log(`Generated payload for ${payload.length} questions.`);
  console.log("Labels:", questions.map((q) => q.label));
}

main();
