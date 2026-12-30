// SPI言語「文の並べ替え」に追加25問（問31〜55、3パート構成）を投入するためのパーサースクリプト。
// ソース: C:\Users\Keisuke Fukui\Downloads\SPI_文の並び替え_練習問題_追加25問.md
//
// Part1（問31〜39）: 文節ア〜オを並べ替えて[3]に来るものを選ぶ。選択肢は常に固定で
//   A:ア　B:イ　C:ウ　D:エ　E:オ。解説はカタカナの文節記号（ア/イ/ウ...）のみを参照し、
//   選択肢記号（A/B/C...）を直接参照しないため、シャッフルしても解説の書き換えは不要。
// Part2（問40〜47）: 5文の並び順（順列そのもの）をA〜Eの中から選ぶ。解説は
//   「...流れが最も論理的であり、Xが正しい。」と選択肢記号を直接参照するため、
//   シャッフル後にXを書き換える必要がある。
// Part3（問48〜55）: 2番目・4番目に来る文の組み合わせをA〜Fの中から選ぶ（6択）。
//   admin APIは選択肢2〜5個までしか受け付けないため、この8問だけは直接SQL INSERTする。
//   解説は「よって、2番目は◯、4番目は◯となり、正解はX。」とXを直接参照するため、
//   同様に書き換えが必要。
//
// 元データはPart1が正解A,B,C,D,E,A,B,C,Dと完全循環、Part3がCに強く偏っている等、
// いずれも位置的な偏りがあるため、各設問の選択肢をシャッフルしてから投入する。
//
// 実行: node scripts/seed-spi-verbal-sentence-order-31-55.mts
// → scripts/seed_spi_verbal_sentence_order_part1.json（admin API投入用、9問）
// → scripts/seed_spi_verbal_sentence_order_part2.json（admin API投入用、8問）
// → scripts/seed_spi_verbal_sentence_order_part3.sql（直接SQL INSERT用、8問）
// を生成（いずれもコミットしない）。

import { readFileSync, writeFileSync } from "node:fs";

const SRC_PATH = "C:\\Users\\Keisuke Fukui\\Downloads\\SPI_文の並び替え_練習問題_追加25問.md";
const LETTERS5 = ["A", "B", "C", "D", "E"] as const;
const LETTERS6 = ["A", "B", "C", "D", "E", "F"] as const;
const KATAKANA5 = ["ア", "イ", "ウ", "エ", "オ"] as const;

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function sqlEscape(s: string): string {
  return s.replace(/'/g, "''");
}

type Question = {
  category: string;
  subCategory: string;
  questionText: string;
  options: string[];
  correctAnswer: number;
  explanation: string[];
  difficulty: number;
  status: string;
  originalityNote: string;
};

function splitOptions(line: string, letters: readonly string[]): { letter: string; text: string }[] {
  const lastLetter = letters[letters.length - 1];
  const re = new RegExp(`　(?=[A-${lastLetter}]:)`);
  const raw = line.split(re).map((s) => s.trim()).filter(Boolean);
  if (raw.length !== letters.length) {
    throw new Error(`expected ${letters.length} options, got ${raw.length}: ${line}`);
  }
  return raw.map((opt) => {
    const m = opt.match(/^([A-F]):(.+)$/);
    if (!m) throw new Error(`bad option "${opt}"`);
    return { letter: m[1], text: m[2] };
  });
}

function extractBlocks(raw: string, startMarker: string, endMarker: string | null): { num: string; text: string }[] {
  const startIdx = raw.indexOf(startMarker);
  const endIdx = endMarker ? raw.indexOf(endMarker) : raw.length;
  const section = raw.slice(startIdx, endIdx === -1 ? raw.length : endIdx);
  const parts = section.split(/\n### 問(\d+)\n/);
  const blocks: { num: string; text: string }[] = [];
  for (let i = 1; i < parts.length; i += 2) {
    blocks.push({ num: parts[i], text: parts[i + 1] });
  }
  return blocks;
}

function main() {
  const raw = readFileSync(SRC_PATH, "utf-8");

  const part1Blocks = extractBlocks(raw, "## Part1", "## Part2");
  const part2Blocks = extractBlocks(raw, "## Part2", "## Part3");
  const part3Blocks = extractBlocks(raw, "## Part3", null);
  console.log(`Part1: ${part1Blocks.length}, Part2: ${part2Blocks.length}, Part3: ${part3Blocks.length}`);

  // ---------- Part1 ----------
  const part1Re =
    /^(次のア〜オの文節を意味が通るように並べ替えたとき、\[３\]に来るものはどれか。)\n\n([\s\S]+?)\n\n(ア[\s\S]+?)\n\n選択肢\nA:ア　B:イ　C:ウ　D:エ　E:オ\n\n\*\*解答・解説\*\*\n正解：([A-E])\n\n([\s\S]+?)\n\n---/;

  const part1Questions: Question[] = [];
  const part1Dist: Record<number, number> = {};
  for (const block of part1Blocks) {
    const m = (block.text + "\n\n---").match(part1Re);
    if (!m) throw new Error(`問${block.num} (Part1): block did not match expected format`);
    const [, stemLine, sentence, fragmentsBlock, correctLetter, explanation] = m;

    const correctOldIdx = LETTERS5.indexOf(correctLetter as (typeof LETTERS5)[number]);
    const correctKatakana = KATAKANA5[correctOldIdx];

    const tagged = KATAKANA5.map((k) => ({ text: k, isCorrect: k === correctKatakana }));
    const shuffled = shuffle(tagged);
    const newCorrectIdx = shuffled.findIndex((o) => o.isCorrect);

    part1Dist[newCorrectIdx] = (part1Dist[newCorrectIdx] ?? 0) + 1;

    part1Questions.push({
      category: "verbal",
      subCategory: "文の並べ替え",
      questionText: `${stemLine}\n\n${sentence}\n\n${fragmentsBlock}`,
      options: shuffled.map((o) => o.text),
      correctAnswer: newCorrectIdx,
      explanation: [explanation.trim()],
      difficulty: 3,
      status: "published",
      originalityNote: "オリジナルで作成した文節並べ替え問題（既存の書籍・問題集からの引用なし）。",
    });
  }
  console.log("Part1 correct_answer distribution:", part1Dist);

  // ---------- Part2 ----------
  const part2Re =
    /^(次のアからオを意味が通るように並べ替えたとき、最も適切な順序をA〜Eの中から1つ選びなさい。)\n\n(ア[\s\S]+?)\n\n選択肢\n(A:.+)\n\n\*\*解答・解説\*\*\n正解：([A-E])\n\n([\s\S]+?)\n\n---/;

  const part2Questions: Question[] = [];
  const part2Dist: Record<number, number> = {};
  for (const block of part2Blocks) {
    const m = (block.text + "\n\n---").match(part2Re);
    if (!m) throw new Error(`問${block.num} (Part2): block did not match expected format`);
    const [, stemLine, sentencesBlock, optionsLine, correctLetter, explanationRaw] = m;

    const options = splitOptions(optionsLine, LETTERS5);
    const correctOldIdx = LETTERS5.indexOf(correctLetter as (typeof LETTERS5)[number]);
    if (options[correctOldIdx].letter !== correctLetter) {
      throw new Error(`問${block.num} (Part2): option order mismatch`);
    }
    const correctText = options[correctOldIdx].text;

    const tagged = options.map((o) => ({ text: o.text, isCorrect: o.text === correctText }));
    const uniqueTexts = new Set(tagged.map((t) => t.text));
    if (uniqueTexts.size !== tagged.length) throw new Error(`問${block.num} (Part2): duplicate option text`);
    const shuffled = shuffle(tagged);
    const newCorrectIdx = shuffled.findIndex((o) => o.isCorrect);
    const newLetter = LETTERS5[newCorrectIdx];

    let explanation = explanationRaw.trim();
    if (correctLetter !== newLetter) {
      const trailingRe = new RegExp(`、${correctLetter}が正しい。\\s*$`);
      if (!trailingRe.test(explanation)) {
        throw new Error(`問${block.num} (Part2): could not find trailing letter pattern to rewrite`);
      }
      explanation = explanation.replace(trailingRe, `、${newLetter}が正しい。`);
    }

    part2Dist[newCorrectIdx] = (part2Dist[newCorrectIdx] ?? 0) + 1;

    part2Questions.push({
      category: "verbal",
      subCategory: "文の並べ替え",
      questionText: `${stemLine}\n\n${sentencesBlock}`,
      options: shuffled.map((o) => o.text),
      correctAnswer: newCorrectIdx,
      explanation: [explanation],
      difficulty: 3,
      status: "published",
      originalityNote: "オリジナルで作成した文章並べ替え問題（既存の書籍・問題集からの引用なし）。",
    });
  }
  console.log("Part2 correct_answer distribution:", part2Dist);

  // ---------- Part3 ----------
  const part3Re =
    /^(次のアからオを意味が通るように並べ替えたとき、2番目と4番目にくる文の組み合わせとして最も適切なものを、A〜Fの中から1つ選びなさい。)\n\n(ア[\s\S]+?)\n\n選択肢\n(A:.+)\n\n\*\*解答・解説\*\*\n正解：([A-F])\n\n([\s\S]+?)\n\n---/;

  type Part3Row = Omit<Question, "options" | "correctAnswer"> & { options: string[]; correctAnswer: number };
  const part3Questions: Part3Row[] = [];
  const part3Dist: Record<number, number> = {};
  for (const block of part3Blocks) {
    const m = (block.text + "\n\n---").match(part3Re);
    if (!m) throw new Error(`問${block.num} (Part3): block did not match expected format`);
    const [, stemLine, sentencesBlock, optionsLine, correctLetter, explanationRaw] = m;

    const options = splitOptions(optionsLine, LETTERS6);
    const correctOldIdx = LETTERS6.indexOf(correctLetter as (typeof LETTERS6)[number]);
    if (options[correctOldIdx].letter !== correctLetter) {
      throw new Error(`問${block.num} (Part3): option order mismatch`);
    }
    const correctText = options[correctOldIdx].text;

    const tagged = options.map((o) => ({ text: o.text, isCorrect: o.text === correctText }));
    const uniqueTexts = new Set(tagged.map((t) => t.text));
    if (uniqueTexts.size !== tagged.length) throw new Error(`問${block.num} (Part3): duplicate option text`);
    const shuffled = shuffle(tagged);
    const newCorrectIdx = shuffled.findIndex((o) => o.isCorrect);
    const newLetter = LETTERS6[newCorrectIdx];

    let explanation = explanationRaw.trim();
    if (correctLetter !== newLetter) {
      const trailingRe = new RegExp(`正解は${correctLetter}。\\s*$`);
      if (!trailingRe.test(explanation)) {
        throw new Error(`問${block.num} (Part3): could not find trailing letter pattern to rewrite`);
      }
      explanation = explanation.replace(trailingRe, `正解は${newLetter}。`);
    }

    part3Dist[newCorrectIdx] = (part3Dist[newCorrectIdx] ?? 0) + 1;

    part3Questions.push({
      category: "verbal",
      subCategory: "文の並べ替え",
      questionText: `${stemLine}\n\n${sentencesBlock}`,
      options: shuffled.map((o) => o.text),
      correctAnswer: newCorrectIdx,
      explanation: [explanation],
      difficulty: 3,
      status: "published",
      originalityNote: "オリジナルで作成した文章並べ替え問題（既存の書籍・問題集からの引用なし）。",
    });
  }
  console.log("Part3 correct_answer distribution:", part3Dist);

  writeFileSync(
    new URL("./seed_spi_verbal_sentence_order_part1.json", import.meta.url),
    JSON.stringify({ questions: part1Questions }, null, 2)
  );
  writeFileSync(
    new URL("./seed_spi_verbal_sentence_order_part2.json", import.meta.url),
    JSON.stringify({ questions: part2Questions }, null, 2)
  );

  const sqlLines = part3Questions.map((q) => {
    const optionsJson = JSON.stringify(q.options);
    const explanationJson = JSON.stringify(q.explanation);
    return `INSERT INTO questions (category, sub_category, question_text, options, correct_answer, explanation, difficulty, status, originality_note) VALUES ('${q.category}', '${q.subCategory}', '${sqlEscape(q.questionText)}', '${sqlEscape(optionsJson)}', ${q.correctAnswer}, '${sqlEscape(explanationJson)}', ${q.difficulty}, '${q.status}', '${sqlEscape(q.originalityNote)}');`;
  });
  writeFileSync(new URL("./seed_spi_verbal_sentence_order_part3.sql", import.meta.url), sqlLines.join("\n") + "\n");

  console.log(`Wrote part1 (${part1Questions.length}), part2 (${part2Questions.length}), part3 (${part3Questions.length}) files.`);
}

main();
