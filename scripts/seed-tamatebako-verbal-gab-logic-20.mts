// 玉手箱「言語」のGAB形式論理読解に、追加20長文（長文1〜20、各4設問=80問）を投入する
// パーサースクリプト。
// ソース:
//   C:\Users\Keisuke Fukui\Downloads\玉手箱_論理読解_練習問題40問_10長文.md（長文1〜10）
//   C:\Users\Keisuke Fukui\Downloads\玉手箱_論理読解_練習問題40問_10長文_パート2.md（長文11〜20）
// → category: tamatebako_verbal, sub_category: 論理的読解（GAB形式）
//
// 【重要】ソースの出題形式は「1長文=4設問をまとめて1問（A〜Dの複合回答から1つ選ぶ）」だが、
// 既存DBの実データは「1設問=1行、選択肢は常に固定3択（正しい／間違っている／判断できない）」
// という完全に異なる形式（tamatebako_englishの論理的読解と同じ設計）。今回は既存の実データ形式に
// 合わせて変換する（1長文=4行、passage_group_idで束ねる）。
//
// ソースの解説文は「設問1は…ため正しい(A)。設問2は…ため間違い(B)。設問3は…(A)。設問4は…(C)。」
// という、各設問の個別判定を明記した形式になっている。これを正規表現で分解すると、
// 「選択肢（A〜Dの複合回答）」や「正解:X」の行を一切パースしなくても、各設問の正解（A/B/C）と
// その設問専用の解説文がそのまま手に入る（両者は常に一致することをソースの複数箇所で確認済み）。
// 抽出した解説文には記号への参照が残らない（"(A)"等の記号部分はそもそも抽出対象に含めていない）ため、
// 3択シャッフル後の書き換えは一切不要。
//
// 実行: node scripts/seed-tamatebako-verbal-gab-logic-20.mts
// → scripts/seed_tamatebako_verbal_gab_logic_20.json を生成（コミットしない）。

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
  "本文から論理的に考えて、設問文は明らかに正しい",
  "本文から論理的に考えて、設問文は明らかに間違っている",
  "本文だけでは、設問文が正しいか間違っているかは判断できない",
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
    /^([\s\S]+?)\n\n設問1\. (.+)\n設問2\. (.+)\n設問3\. (.+)\n設問4\. (.+)\n\n\*\*選択肢\*\*\n(?:[A-D]：.+\n){4}\n<details><summary>解答・解説<\/summary>\n\n正解:[A-D]\n\n([\s\S]+?)\n<\/details>\n\n---/;
  const explRe = /設問(\d)は(.+?)\(([A-C])\)。/g;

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
        throw new Error(`長文${block.num}: explanation order mismatch (expected 設問${i + 1}, got 設問${num})`);
      }
      const correctOldIdx = JUDGMENT_LETTERS.indexOf(letter as (typeof JUDGMENT_LETTERS)[number]);
      const correctText = JUDGMENT_OPTIONS[correctOldIdx];

      const tagged = JUDGMENT_OPTIONS.map((o) => ({ text: o, isCorrect: o === correctText }));
      const shuffled = shuffle(tagged);
      const newCorrectIdx = shuffled.findIndex((o) => o.isCorrect);
      dist[newCorrectIdx] = (dist[newCorrectIdx] ?? 0) + 1;

      questions.push({
        category: "tamatebako_verbal",
        subCategory: "論理的読解（GAB形式）",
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
  const part1 = parseFile("C:\\Users\\Keisuke Fukui\\Downloads\\玉手箱_論理読解_練習問題40問_10長文.md", 15001);
  const part2 = parseFile(
    "C:\\Users\\Keisuke Fukui\\Downloads\\玉手箱_論理読解_練習問題40問_10長文_パート2.md",
    15011
  );
  const all = [...part1, ...part2];

  console.log(`Built ${all.length} questions total across ${all.length / 4} passages.`);
  writeFileSync(
    new URL("./seed_tamatebako_verbal_gab_logic_20.json", import.meta.url),
    JSON.stringify({ questions: all }, null, 2)
  );
  console.log("Wrote scripts/seed_tamatebako_verbal_gab_logic_20.json");
}

main();
