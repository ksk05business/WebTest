// SCOA「英語/英文法・語法」向け、ユーザー提供の文法問題（追加15問）を取り込むスクリプト。
// 元データ: C:\Users\Keisuke Fukui\Downloads\SCOA英語文法語法追加問題15問.md
// 選択肢はア〜エの4択、1行にまとめて記載されている。
// 元データは正解がイ（2番目）に偏っていたため、出題時の偏りを避けるためスクリプト側で選択肢を
// シャッフルする（解説文に選択肢記号への言及は無いため、シャッフル後の解説文修正は不要）。
//
// 実行: node scripts/seed-scoa-english-grammar-set4.mts
// → scripts/seed_scoa_english_grammar_set4.json を生成（このjsonファイル自体はコミットしない）。

import { readFileSync, writeFileSync } from "node:fs";

const SRC_PATH = "C:\\Users\\Keisuke Fukui\\Downloads\\SCOA英語文法語法追加問題15問.md";
const CATEGORY = "scoa_english";
const SUB_CATEGORY = "英文法・語法";
const ORIGINALITY_NOTE = "ユーザー提供のオリジナル問題（SCOA英語分野: 英文法・語法 追加問題）";
const LETTERS = ["ア", "イ", "ウ", "エ"];

type ParsedQuestion = {
  number: string;
  questionText: string;
  choices: string[];
  correctIndex: number;
  explanation: string;
};

function splitChoices(line: string, number: string): string[] {
  const raw = line.split(/(?=[アイウエ]．)/).map((s) => s.trim()).filter(Boolean);
  if (raw.length !== 4) {
    throw new Error(`expected 4 choices for ${number}, got ${raw.length}`);
  }
  return raw.map((l) => l.replace(/^[アイウエ]．\s*/, "").trim());
}

function parseBlocks(raw: string): ParsedQuestion[] {
  const headingRe = /^### (問\d+)$/gm;
  const matches = [...raw.matchAll(headingRe)];
  const results: ParsedQuestion[] = [];

  for (let i = 0; i < matches.length; i++) {
    const start = matches[i].index!;
    const end = i + 1 < matches.length ? matches[i + 1].index! : raw.length;
    const number = matches[i][1].trim();
    const body = raw.slice(start, end);

    const detailsIndex = body.indexOf("<details>");
    if (detailsIndex === -1) throw new Error(`<details> not found for ${number}`);
    const questionPart = body.slice(0, detailsIndex);

    const choiceLineMatch = questionPart.match(/^[アイウエ]．.+$/m);
    if (!choiceLineMatch) throw new Error(`no choice line found for ${number}`);
    const stem = questionPart
      .slice(questionPart.indexOf("\n", questionPart.indexOf(number)) + 1, choiceLineMatch.index)
      .trim();
    const choices = splitChoices(choiceLineMatch[0], number);

    const answerMatch = body.match(/【解答】([アイウエ])/);
    if (!answerMatch) throw new Error(`answer not found for ${number}`);
    const correctIndex = LETTERS.indexOf(answerMatch[1]);

    const explanationMatch = body.match(/【解説】([\s\S]*?)<\/details>/);
    if (!explanationMatch) throw new Error(`explanation not found for ${number}`);
    const explanation = explanationMatch[1].trim();

    results.push({ number, questionText: stem, choices, correctIndex, explanation });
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
  if (questions.length !== 15) {
    throw new Error(`Expected 15 questions, got ${questions.length}`);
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
      originalityNote: ORIGINALITY_NOTE,
    };
  });

  writeFileSync(
    new URL("./seed_scoa_english_grammar_set4.json", import.meta.url),
    JSON.stringify({ questions: payload })
  );
  console.log(`Generated payload for ${payload.length} questions.`);
}

main();
