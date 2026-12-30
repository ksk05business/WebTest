// SCOA「英語/和文英訳・英文和訳・英会話」向け、ユーザー提供の追加問題（30問:
// 和文英訳10・英文和訳10・英会話10）を取り込むスクリプト。
// 元データ: C:\Users\Keisuke Fukui\Downloads\SCOA英語追加問題30問_和文英訳英文和訳英会話.md
// 元データは30問全問で正解が選択肢1だったため、出題時の偏りを避けるためスクリプト側で選択肢を
// シャッフルする（解説文に選択肢番号への言及は無いため、シャッフル後の解説文修正は不要）。
//
// 実行: node scripts/seed-scoa-english-translation-set5.mts
// → scripts/seed_scoa_english_translation_set5.json を生成（このjsonファイル自体はコミットしない）。

import { readFileSync, writeFileSync } from "node:fs";

const SRC_PATH = "C:\\Users\\Keisuke Fukui\\Downloads\\SCOA英語追加問題30問_和文英訳英文和訳英会話.md";
const CATEGORY = "scoa_english";
const SUB_CATEGORY = "和文英訳・英文和訳・英会話";

const INSTRUCTIONS: Record<string, string> = {
  和文英訳: "次の文の英訳として最も適切なものを選びなさい。",
  英文和訳: "次の文の和訳として適切なものを選びなさい。",
  英会話: "次の会話が成り立つように、空欄に入る最も適切なものを選びなさい。",
};

type ParsedQuestion = {
  label: string;
  number: string;
  questionText: string;
  choices: string[];
  correctIndex: number;
  explanation: string;
};

function parseSections(raw: string) {
  const sectionRe = /^## 【(.+?)】\([^)]*\)$/gm;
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
    if (detailsIndex === -1) throw new Error(`<details> not found for ${section.label} ${number}`);
    const questionPart = body.slice(0, detailsIndex);

    const firstChoiceMatch = questionPart.match(/^\d\.\s+.+$/m);
    if (!firstChoiceMatch) throw new Error(`no choices found for ${section.label} ${number}`);
    const stem = questionPart
      .slice(questionPart.indexOf("\n", questionPart.indexOf(number)) + 1, firstChoiceMatch.index)
      .trim();

    const choiceMatches = [...questionPart.matchAll(/^(\d)\.\s+(.+)$/gm)];
    if (choiceMatches.length !== 5) {
      throw new Error(`expected 5 choices for ${section.label} ${number}, got ${choiceMatches.length}`);
    }
    const choices = choiceMatches.map((m) => m[2].trim());

    const answerMatch = body.match(/【解答】(\d)/);
    if (!answerMatch) throw new Error(`answer not found for ${section.label} ${number}`);
    const correctIndex = Number(answerMatch[1]) - 1;

    const explanationMatch = body.match(/【解説】([\s\S]*?)<\/details>/);
    if (!explanationMatch) throw new Error(`explanation not found for ${section.label} ${number}`);
    const explanation = explanationMatch[1].trim();

    const instruction = INSTRUCTIONS[section.label];
    if (!instruction) throw new Error(`unknown section label: ${section.label}`);
    const questionText = `${instruction}\n${stem}`;

    results.push({ label: section.label, number, questionText, choices, correctIndex, explanation });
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
  if (questions.length !== 30) {
    throw new Error(`Expected 30 questions, got ${questions.length}`);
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
      originalityNote: `ユーザー提供のオリジナル問題（SCOA英語分野: ${q.label} 追加問題）`,
    };
  });

  writeFileSync(
    new URL("./seed_scoa_english_translation_set5.json", import.meta.url),
    JSON.stringify({ questions: payload })
  );
  console.log(`Generated payload for ${payload.length} questions.`);
  const byLabel: Record<string, number> = {};
  questions.forEach((q) => (byLabel[q.label] = (byLabel[q.label] ?? 0) + 1));
  console.log("By label:", byLabel);
}

main();
