// 玉手箱「言語」の趣旨把握に、パート3(問題41〜60、20問)を追加投入するパーサースクリプト。
// ソース: C:\Users\Keisuke Fukui\Downloads\玉手箱_言語分野_練習問題20題_パート3.md
// → category: tamatebako_verbal, sub_category: 趣旨把握
//
// scripts/seed-tamatebako-shushi-hakuaku-40.mts（パート1+2、40問）と同じ変換方式。
// 既存50問（パート1+2の40問＋別途追加済みの10問）とテーマの重複はDB確認済みでなし。
//
// 実行: node scripts/seed-tamatebako-shushi-hakuaku-part3.mts
// → scripts/seed_tamatebako_shushi_hakuaku_part3.json を生成（コミットしない）。

import { readFileSync, writeFileSync } from "node:fs";

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const LETTERS5 = ["A", "B", "C", "D", "E"] as const;

// 解説文中の「[A-E](・[A-E])*(は|が)」トークンだけを、シャッフル後の新しい記号に置き換える。
// 元の文の並び順・接続表現・句読点は一切変更しない（トークンの置換のみ）。
function rewriteExplanation(text: string, oldToNew: Record<string, string>): string {
  const re = /([A-E](?:・[A-E])*)(は|が)/g;
  const matches = [...text.matchAll(re)];
  if (matches.length === 0) return text;
  let result = "";
  let cursor = 0;
  for (const m of matches) {
    result += text.slice(cursor, m.index);
    const oldLetters = m[1].split("・");
    const newLetters = oldLetters.map((l) => {
      const nl = oldToNew[l];
      if (!nl) throw new Error(`no mapping for letter "${l}" in "${text}"`);
      return nl;
    });
    result += newLetters.join("・") + m[2];
    cursor = (m.index ?? 0) + m[0].length;
  }
  result += text.slice(cursor);
  return result;
}

type Question = {
  category: string;
  subCategory: string;
  title: string;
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
    /^([\s\S]+?)\n\n\*\*選択肢\*\*\nA[：:](.+)\nB[：:](.+)\nC[：:](.+)\nD[：:](.+)\nE[：:](.+)\n\n<details><summary>解答・解説<\/summary>\n\n正解:([A-E])\n\n([\s\S]+?)\n<\/details>\n\n---/;

  const questions: Question[] = [];
  const dist: Record<number, number> = {};

  for (const block of blocks) {
    const m = (block.text + "\n\n---").match(blockRe);
    if (!m) throw new Error(`問題${block.num}: block did not match expected format`);
    const [, passage, optA, optB, optC, optD, optE, correctLetter, explanationRaw] = m;

    const options = [
      { letter: "A", text: optA.trim() },
      { letter: "B", text: optB.trim() },
      { letter: "C", text: optC.trim() },
      { letter: "D", text: optD.trim() },
      { letter: "E", text: optE.trim() },
    ];
    const correctOldIdx = LETTERS5.indexOf(correctLetter as (typeof LETTERS5)[number]);
    const correctText = options[correctOldIdx].text;

    const tagged = options.map((o) => ({ letter: o.letter, text: o.text, isCorrect: o.text === correctText }));
    const uniqueTexts = new Set(tagged.map((t) => t.text));
    if (uniqueTexts.size !== tagged.length) throw new Error(`問題${block.num}: duplicate option text`);
    const shuffled = shuffle(tagged);
    const newCorrectIdx = shuffled.findIndex((o) => o.isCorrect);

    const oldToNew: Record<string, string> = {};
    shuffled.forEach((o, newIdx) => {
      oldToNew[o.letter] = LETTERS5[newIdx];
    });

    const explanation = rewriteExplanation(explanationRaw.trim(), oldToNew);
    dist[newCorrectIdx] = (dist[newCorrectIdx] ?? 0) + 1;

    questions.push({
      category: "tamatebako_verbal",
      subCategory: "趣旨把握",
      title: block.theme.trim(),
      questionText: `${passage.trim()}\n\n【設問】\n次の文章を読み、本文の趣旨として最も適切なものを選びなさい。`,
      options: shuffled.map((o) => o.text),
      correctAnswer: newCorrectIdx,
      explanation: [explanation],
      difficulty: 3,
      status: "published",
      originalityNote: "オリジナルで書き下ろした文章題（既存記事等からの引用なし）。",
    });
  }
  console.log("correct_answer distribution:", dist);
  return questions;
}

function main() {
  const all = parseFile("C:\\Users\\Keisuke Fukui\\Downloads\\玉手箱_言語分野_練習問題20題_パート3.md");

  console.log(`Built ${all.length} questions total.`);
  writeFileSync(
    new URL("./seed_tamatebako_shushi_hakuaku_part3.json", import.meta.url),
    JSON.stringify({ questions: all }, null, 2)
  );
  console.log("Wrote scripts/seed_tamatebako_shushi_hakuaku_part3.json");
}

main();
