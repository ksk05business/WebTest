// 玉手箱「言語」の趣旨判定に、パート3(長文21〜30、各4設問=40問)を投入するパーサースクリプト。
// ソース: C:\Users\Keisuke Fukui\Downloads\玉手箱_趣旨判定_練習問題40問_10長文_パート3.md
// → category: tamatebako_verbal, sub_category: 趣旨判定（IMAGES形式）
//
// scripts/seed-tamatebako-verbal-shushi-hantei-20.mts（パート1+2、groupId 16001〜16020）と同じ変換方式。
// 本番D1の既存データはmax passage_group_id=16020のため、今回は16021始まりを使う。
//
// 実行: node scripts/seed-tamatebako-verbal-shushi-hantei-part3.mts
// → scripts/seed_tamatebako_verbal_shushi_hantei_part3.json を生成（コミットしない）。

import { readFileSync, writeFileSync } from "node:fs";

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const JUDGMENT_OPTIONS = [
  "筆者が一番訴えたいこと（趣旨）が述べられている",
  "本文に書かれているが、一番訴えたいことではない",
  "本文には関係ないことが書かれている",
];
const JUDGMENT_LETTERS = ["A", "B", "C"] as const;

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
  passageGroupId: number;
};

function parseFile(srcPath: string, groupIdStart: number): Question[] {
  const raw = "\n" + readFileSync(srcPath, "utf-8");
  const parts = raw.split(/\n## 長文(\d+)\(テーマ:(.+?)\)\n/);
  const blocks: { num: string; theme: string; text: string }[] = [];
  for (let i = 1; i < parts.length; i += 3) blocks.push({ num: parts[i], theme: parts[i + 1], text: parts[i + 2] });
  console.log(`${srcPath}: ${blocks.length} blocks`);

  const blockRe =
    /^([\s\S]+?)\n\n設問\(1\) (.+)\n設問\(2\) (.+)\n設問\(3\) (.+)\n設問\(4\) (.+)\n\n\*\*選択肢\*\*\n(?:[A-D]：.+\n){4}\n<details><summary>解答・解説<\/summary>\n\n正解:[A-D]\n\n([\s\S]+?)\n<\/details>\n\n---/;
  const explRe = /\((\d)\)は(.+?)ため([A-C])。/g;

  const questions: Question[] = [];
  const dist: Record<number, number> = {};
  let groupId = groupIdStart;

  for (const block of blocks) {
    const m = (block.text + "\n\n---").match(blockRe);
    if (!m) throw new Error(`長文${block.num}: block did not match expected format`);
    const [, passage, stem1, stem2, stem3, stem4, explBlock] = m;
    const stems = [stem1, stem2, stem3, stem4];

    const explMatches = [...explBlock.matchAll(explRe)];
    if (explMatches.length !== 4) {
      throw new Error(`長文${block.num}: expected 4 explanation segments, got ${explMatches.length}`);
    }

    const gId = groupId++;

    for (let i = 0; i < 4; i++) {
      const [, num, content, letter] = explMatches[i];
      if (num !== String(i + 1)) {
        throw new Error(`長文${block.num}: explanation order mismatch (expected (${i + 1}), got (${num}))`);
      }
      const correctOldIdx = JUDGMENT_LETTERS.indexOf(letter as (typeof JUDGMENT_LETTERS)[number]);
      const correctText = JUDGMENT_OPTIONS[correctOldIdx];

      const tagged = JUDGMENT_OPTIONS.map((o) => ({ text: o, isCorrect: o === correctText }));
      const shuffled = shuffle(tagged);
      const newCorrectIdx = shuffled.findIndex((o) => o.isCorrect);
      dist[newCorrectIdx] = (dist[newCorrectIdx] ?? 0) + 1;

      questions.push({
        category: "tamatebako_verbal",
        subCategory: "趣旨判定（IMAGES形式）",
        title: block.theme.trim(),
        questionText: `${passage.trim()}\n\n【設問】\n${stems[i].trim()}`,
        options: shuffled.map((o) => o.text),
        correctAnswer: newCorrectIdx,
        explanation: [content.trim().replace(/^、/, "").trim() + "。"],
        difficulty: 3,
        status: "published",
        originalityNote: "オリジナルで書き下ろした文章題（既存記事等からの引用なし）。",
        passageGroupId: gId,
      });
    }
  }
  console.log("correct_answer distribution:", dist);
  return questions;
}

function main() {
  const all = parseFile(
    "C:\\Users\\Keisuke Fukui\\Downloads\\玉手箱_趣旨判定_練習問題40問_10長文_パート3.md",
    16021
  );

  console.log(`Built ${all.length} questions total across ${all.length / 4} passages.`);
  writeFileSync(
    new URL("./seed_tamatebako_verbal_shushi_hantei_part3.json", import.meta.url),
    JSON.stringify({ questions: all }, null, 2)
  );
  console.log("Wrote scripts/seed_tamatebako_verbal_shushi_hantei_part3.json");
}

main();
