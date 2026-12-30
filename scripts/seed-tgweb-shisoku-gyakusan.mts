// TG-WEB新型「四則演算」に、tgweb_gyakusan.html（第36〜65問、30問）と
// tgweb_gyakusan2.html（第66〜95問、30問）を投入するパーサースクリプト。
//
// 形式: <div class="qtext">に逆算式、<div class="choices">にA〜Dの4択、
// <div class="ans">の先頭に「正解：X（value）<br>」、続けて計算過程と「誤答解説：」で
// 誤答の選択肢（B・C・Dの一部）の理由を説明する。
//
// 選択肢をシャッフルし、(1)先頭の「正解：X（」のXと、(2)解説文中に断続的に現れる
// 「{letter}は」という誤答選択肢への言及を、すべて新しいラベルに一括で置き換える
// （A→B→C→Dのような循環置換でも安全なよう、置換前の文字列を参照する関数コールバックで
// 一括処理する）。
//
// 実行: node scripts/seed-tgweb-shisoku-gyakusan.mts
// → scripts/seed_tgweb_shisoku_gyakusan.json を生成（コミットしない）。

import { readFileSync, writeFileSync } from "node:fs";

const SRC_PATHS = [
  "C:\\Users\\Keisuke Fukui\\Downloads\\tgweb_gyakusan3.html",
];

const LETTERS4 = ["A", "B", "C", "D"] as const;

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
  const raw = readFileSync(srcPath, "utf-8");
  const parts = raw.split(/<div class="q"><div class="qtitle">【第(\d+)問】<\/div>/);
  const blocks: { num: string; text: string }[] = [];
  for (let i = 1; i < parts.length; i += 2) blocks.push({ num: parts[i], text: parts[i + 1] });
  console.log(`${srcPath}: ${blocks.length} blocks`);

  const blockRe =
    /<div class="qtext">([\s\S]+?)<\/div>\n<div class="choices">(.+?)<\/div>\n<details><summary>解答・解説<\/summary><div class="ans">\n([\s\S]+?)\n<\/div><\/details><\/div>/;

  const questions: Question[] = [];
  const dist: Record<number, number> = {};

  for (const block of blocks) {
    const m = block.text.match(blockRe);
    if (!m) throw new Error(`第${block.num}問: block did not match expected format`);
    const [, qtextRaw, choicesRaw, ansRaw] = m;

    const options = choicesRaw.split("　").map((chunk) => {
      const om = chunk.match(/^([A-D])：(.+)$/);
      if (!om) throw new Error(`第${block.num}問: bad option chunk "${chunk}"`);
      return { letter: om[1], text: om[2].trim() };
    });
    if (options.length !== 4) throw new Error(`第${block.num}問: expected 4 options, got ${options.length}`);

    const correctMatch = ansRaw.match(/^正解：([A-D])（/);
    if (!correctMatch) throw new Error(`第${block.num}問: leading 正解：X（ not found`);
    const correctLetter = correctMatch[1];
    const correctOldIdx = LETTERS4.indexOf(correctLetter as (typeof LETTERS4)[number]);
    if (options[correctOldIdx].letter !== correctLetter) {
      throw new Error(`第${block.num}問: option order mismatch`);
    }
    const correctText = options[correctOldIdx].text;

    const tagged = options.map((o) => ({ letter: o.letter, text: o.text, isCorrect: o.text === correctText }));
    const uniqueTexts = new Set(tagged.map((t) => t.text));
    if (uniqueTexts.size !== tagged.length) throw new Error(`第${block.num}問: duplicate option text`);
    const shuffled = shuffle(tagged);
    const newCorrectIdx = shuffled.findIndex((o) => o.isCorrect);
    dist[newCorrectIdx] = (dist[newCorrectIdx] ?? 0) + 1;

    const oldToNew: Record<string, string> = {};
    shuffled.forEach((o, newIdx) => {
      oldToNew[o.letter] = LETTERS4[newIdx];
    });

    let newAnsRaw = ansRaw.replace(/^正解：([A-D])（/, (_all, letter) => `正解：${oldToNew[letter]}（`);
    newAnsRaw = newAnsRaw.replace(/([A-D])は/g, (_all, letter) => `${oldToNew[letter]}は`);

    const explanation = newAnsRaw
      .split("<br>")
      .map((line) => line.trim())
      .filter(Boolean);

    questions.push({
      category: "tgweb_new_math",
      subCategory: "四則演算",
      title: null,
      questionText: `次の式の〇に当てはまる数値を求めなさい。\n\n${qtextRaw.trim()}`,
      options: shuffled.map((o) => o.text),
      correctAnswer: newCorrectIdx,
      explanation,
      difficulty: 3,
      status: "published",
      originalityNote: "オリジナルで書き下ろした計算問題（既存教材からの引用なし）。",
    });
  }
  console.log("correct_answer distribution:", dist);
  return questions;
}

function main() {
  const all = SRC_PATHS.flatMap(parseFile);
  console.log(`Built ${all.length} questions total.`);
  writeFileSync(
    new URL("./seed_tgweb_shisoku_gyakusan3.json", import.meta.url),
    JSON.stringify({ questions: all }, null, 2)
  );
  console.log("Wrote scripts/seed_tgweb_shisoku_gyakusan3.json");
}

main();
