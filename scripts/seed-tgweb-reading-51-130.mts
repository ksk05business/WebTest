// TG-WEB従来型「長文読解」に追加80問（問題51〜90, 91〜130）を投入するパーサースクリプト。
// ソース:
//   C:\Users\Keisuke Fukui\Downloads\TGWEB_長文読解問題_オリジナル追加40題(51-90).md
//   C:\Users\Keisuke Fukui\Downloads\TGWEB_長文読解問題_オリジナル追加40題(91-130).md
// → category: tgweb_verbal_reading, sub_category: 長文読解
//
// 既存データ（50問、passage_group_id無し＝1問1段落の独立問題）と同じ形式:
// 1段落の文章＋「本文の内容と合致するものはどれか」形式の5択。
// 選択肢をシャッフルし、解説文末尾の「よって、正解はXとなる。」のXを新ラベルに置換する。
//
// 実行: node scripts/seed-tgweb-reading-51-130.mts
// → scripts/seed_tgweb_reading_51_130.json を生成（コミットしない）。

import { readFileSync, writeFileSync } from "node:fs";

const SRC_PATHS = [
  "C:\\Users\\Keisuke Fukui\\Downloads\\TGWEB_長文読解問題_オリジナル追加40題(51-90).md",
  "C:\\Users\\Keisuke Fukui\\Downloads\\TGWEB_長文読解問題_オリジナル追加40題(91-130).md",
];

const LETTERS5 = ["A", "B", "C", "D", "E"] as const;

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

type Question = {
  category: string;
  subCategory: string;
  title: string | null;
  questionText: string;
  options: string[];
  correctAnswer: number;
  explanation: string[];
  difficulty: number;
  status: string;
  originalityNote: string;
};

function parseFile(srcPath: string): Question[] {
  const raw = "\n" + readFileSync(srcPath, "utf-8");
  const parts = raw.split(/\n## 問題(\d+)\(テーマ:(.+?)\)\n/);
  const blocks: { num: string; theme: string; text: string }[] = [];
  for (let i = 1; i < parts.length; i += 3) blocks.push({ num: parts[i], theme: parts[i + 1], text: parts[i + 2] });
  console.log(`${srcPath}: ${blocks.length} blocks`);

  const blockRe =
    /(.+)\n\n選択肢\n(.+)\n\n<details><summary>解答・解説を見る<\/summary>\n\n正解:([A-E])\n\n([\s\S]+?)\n\n<\/details>\n\n---/;

  const questions: Question[] = [];
  const dist: Record<number, number> = {};

  for (const block of blocks) {
    const m = block.text.match(blockRe);
    if (!m) throw new Error(`問題${block.num}: block did not match expected format`);
    const [, passage, optionsLine, correctLetter, explanationRaw] = m;

    // ソース内で選択肢区切りが全角スペースではなく半角スペース2つ以上になっている
    // 誤植（問題122）があるため、区切り記号を正規化してから分割する。
    const normalizedOptionsLine = optionsLine.trim().replace(/\s+(?=[A-E]:)/g, "　");
    const options = normalizedOptionsLine.split("　").map((chunk) => {
      const om = chunk.match(/^([A-E]):(.+)$/);
      if (!om) throw new Error(`問題${block.num}: bad option chunk "${chunk}"`);
      return { letter: om[1], text: om[2].trim() };
    });
    if (options.length !== 5) throw new Error(`問題${block.num}: expected 5 options, got ${options.length}`);

    const correctOldIdx = LETTERS5.indexOf(correctLetter as (typeof LETTERS5)[number]);
    if (options[correctOldIdx].letter !== correctLetter) {
      throw new Error(`問題${block.num}: option order mismatch`);
    }
    const correctText = options[correctOldIdx].text;

    const tagged = options.map((o) => ({ letter: o.letter, text: o.text, isCorrect: o.text === correctText }));
    const uniqueTexts = new Set(tagged.map((t) => t.text));
    if (uniqueTexts.size !== tagged.length) throw new Error(`問題${block.num}: duplicate option text`);
    const shuffled = shuffle(tagged);
    const newCorrectIdx = shuffled.findIndex((o) => o.isCorrect);
    dist[newCorrectIdx] = (dist[newCorrectIdx] ?? 0) + 1;

    const newLetter = LETTERS5[newCorrectIdx];
    const explTemplate = `よって、正解は${correctLetter}となる。`;
    if (!explanationRaw.includes(explTemplate)) {
      throw new Error(`問題${block.num}: expected explanation template not found`);
    }
    const explanation = explanationRaw.replace(explTemplate, `よって、正解は${newLetter}となる。`);

    questions.push({
      category: "tgweb_verbal_reading",
      subCategory: "長文読解",
      title: null,
      questionText: `次の文章を読み、本文の内容と合致するものとして、最も適切なものはどれか。\n\n${passage.trim()}`,
      options: shuffled.map((o) => o.text),
      correctAnswer: newCorrectIdx,
      explanation: [explanation.trim()],
      difficulty: 3,
      status: "published",
      originalityNote: "オリジナルで書き下ろした文章題（既存記事等からの引用なし）。",
    });
  }
  console.log("correct_answer distribution:", dist);
  return questions;
}

function main() {
  const all = SRC_PATHS.flatMap(parseFile);
  console.log(`Built ${all.length} questions total.`);
  writeFileSync(
    new URL("./seed_tgweb_reading_51_130.json", import.meta.url),
    JSON.stringify({ questions: all }, null, 2)
  );
  console.log("Wrote scripts/seed_tgweb_reading_51_130.json");
}

main();
