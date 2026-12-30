// TG-WEB従来型「並べ替え」に追加50問（問題41〜90）を投入するパーサースクリプト。
// ソース: C:\Users\Keisuke Fukui\Downloads\TGWEB_並べ替え問題_オリジナル追加50題(41-90).md
// → category: tgweb_traditional_verbal, sub_category: 並べ替え
//
// 既存データ（既存40問、id 2187〜等）と同じ形式: 【A】〜【E】の5文＋5つの並び順選択肢（A〜Eラベル）。
// 選択肢（並び順の組み合わせ）をシャッフルし、正解ラベルを再マッピングする。解説文中の
// 「〜を含むのはXのみであるため、正解はXとなる。」という定型末尾のXのみを新ラベルに置換する
// （文中に登場する他のA〜Eは文章内の【A】〜【E】（原文の文番号）への言及であり、選択肢ラベルとは
// 無関係なため書き換えない）。
//
// 実行: node scripts/seed-tgweb-reorder-41-90.mts
// → scripts/seed_tgweb_reorder_41_90.json を生成（コミットしない）。

import { readFileSync, writeFileSync } from "node:fs";

const SRC = "C:\\Users\\Keisuke Fukui\\Downloads\\TGWEB_並べ替え問題_オリジナル追加50題(41-90).md";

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

function main() {
  const raw = "\n" + readFileSync(SRC, "utf-8");
  const parts = raw.split(/\n## 問題(\d+)\(テーマ:(.+?)\)\n/);
  const blocks: { num: string; theme: string; text: string }[] = [];
  for (let i = 1; i < parts.length; i += 3) blocks.push({ num: parts[i], theme: parts[i + 1], text: parts[i + 2] });
  console.log(`Found ${blocks.length} blocks.`);

  const blockRe =
    /【A】(.+)\n【B】(.+)\n【C】(.+)\n【D】(.+)\n【E】(.+)\n\n選択肢\n(.+)\n\n<details><summary>解答・解説を見る<\/summary>\n\n正解:([A-E])\n\n([\s\S]+?)\n\n<\/details>\n\n---/;

  const questions: Question[] = [];
  const dist: Record<number, number> = {};

  for (const block of blocks) {
    const m = block.text.match(blockRe);
    if (!m) throw new Error(`問題${block.num}: block did not match expected format`);
    const [, sA, sB, sC, sD, sE, optionsLine, correctLetter, explanationRaw] = m;

    const options = optionsLine.trim().split("　").map((chunk) => {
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
    const explTemplate = `を含むのは${correctLetter}のみであるため、正解は${correctLetter}となる。`;
    if (!explanationRaw.includes(explTemplate)) {
      throw new Error(`問題${block.num}: expected explanation template not found`);
    }
    const explanation = explanationRaw.replace(
      explTemplate,
      `を含むのは${newLetter}のみであるため、正解は${newLetter}となる。`
    );

    questions.push({
      category: "tgweb_traditional_verbal",
      subCategory: "並べ替え",
      title: null,
      questionText: `次のA〜Eの各文を、意味が通る文章になるように並べ替えた場合、最も妥当なものはどれか。\n\n【A】${sA.trim()}\n【B】${sB.trim()}\n【C】${sC.trim()}\n【D】${sD.trim()}\n【E】${sE.trim()}`,
      options: shuffled.map((o) => o.text),
      correctAnswer: newCorrectIdx,
      explanation: [explanation.trim()],
      difficulty: 3,
      status: "published",
      originalityNote: "オリジナルで書き下ろした文章題（既存記事等からの引用なし）。",
    });
  }

  console.log(`Built ${questions.length} questions.`);
  console.log("correct_answer distribution:", dist);

  writeFileSync(
    new URL("./seed_tgweb_reorder_41_90.json", import.meta.url),
    JSON.stringify({ questions }, null, 2)
  );
  console.log("Wrote scripts/seed_tgweb_reorder_41_90.json");
}

main();
