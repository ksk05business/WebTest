// SCOA「英語（文法・語彙・イディオム・アクセント）」向け、ユーザー提供の英語問題（追加40問:
// 英会話10・和文英訳10・英文和訳10・発音10）を取り込むスクリプト。
// 元データ: C:\Users\Keisuke Fukui\Downloads\SCOA英語練習問題40問_英会話和文英訳英文和訳発音.md
// 元データは英会話・和文英訳・英文和訳の30問すべてで正解が選択肢1に偏っていたため、
// 出題時の偏りを避けるためスクリプト側で選択肢をシャッフルする（解説文に選択肢番号への
// 言及は無いため、シャッフル後の解説文修正は不要）。
// 発音問題の<u>タグ（下線部）はアプリ側でHTMLとして解釈されないため、既存の空欄表記
// 「【　　】」に合わせて【】で置き換える。
//
// 実行: node scripts/seed-scoa-english-set3.mts
// → scripts/seed_scoa_english_set3.json を生成（このjsonファイル自体はコミットしない）。

import { readFileSync, writeFileSync } from "node:fs";

const SRC_PATH = "C:\\Users\\Keisuke Fukui\\Downloads\\SCOA英語練習問題40問_英会話和文英訳英文和訳発音.md";
const CATEGORY = "scoa_english";
const SUB_CATEGORY = "文法・語彙・イディオム・アクセント";

type ParsedQuestion = {
  label: string;
  number: string;
  questionText: string;
  choices: string[]; // index0-4がそのまま1〜5の選択肢
  correctIndex: number; // 0始まり
  explanation: string;
};

function buildQuestionText(label: string, instruction: string, stem: string): string {
  if (label === "発音") {
    const converted = stem.replace(/<u>(.+?)<\/u>/g, "【$1】");
    return `次の単語の【】で示した部分と同じ発音を含む単語を1つ選びなさい。\n${converted}`;
  }
  return `${instruction}。\n${stem}`;
}

function parseSections(raw: string) {
  const sectionRe = /^## 【(.+?)】\(([^)]*)\)$/gm;
  return [...raw.matchAll(sectionRe)].map((m) => ({
    index: m.index!,
    label: m[1].trim(),
    instruction: m[2].trim(),
  }));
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

    const questionText = buildQuestionText(section.label, section.instruction, stem);
    // 発音セクションは下線部(<u>)を【】表記に置き換えているため、解説文中の「下線部」という
    // 言い回しも合わせて置き換える。解説内の1〜5番の内訳リストは選択肢の並び順と対応しており、
    // シャッフルすると対応関係が崩れてしまうため、発音セクションはシャッフル対象から除外する
    // （下記main()のisShuffleTarget参照。幸い発音セクションは元々の正解が1〜4番に分散しており
    // 偏りが無いため、シャッフルしない選択でも出題の公平性は保たれる）。
    const fixedExplanation =
      section.label === "発音" ? explanation.replace(/下線部/g, "【】で示した部分") : explanation;

    results.push({ label: section.label, number, questionText, choices, correctIndex, explanation: fixedExplanation });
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
  if (questions.length !== 40) {
    throw new Error(`Expected 40 questions, got ${questions.length}`);
  }

  const payload = questions.map((q) => {
    // 発音セクションの解説は選択肢の並び順に対応した1〜5番の内訳リストを含んでおり、
    // シャッフルすると対応が崩れるため対象外とする（このセクションのみ元々正解が分散していて
    // 偏りが無いため、シャッフルしなくても出題の公平性は保たれる）。
    const indexed = q.choices.map((text, i) => ({ text, isCorrect: i === q.correctIndex }));
    const shuffled = q.label === "発音" ? indexed : shuffle(indexed);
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
      originalityNote: `ユーザー提供のオリジナル問題（SCOA英語分野: ${q.label}）`,
    };
  });

  writeFileSync(
    new URL("./seed_scoa_english_set3.json", import.meta.url),
    JSON.stringify({ questions: payload })
  );
  console.log(`Generated payload for ${payload.length} questions.`);
  const byLabel: Record<string, number> = {};
  questions.forEach((q) => (byLabel[q.label] = (byLabel[q.label] ?? 0) + 1));
  console.log("By label:", byLabel);
}

main();
