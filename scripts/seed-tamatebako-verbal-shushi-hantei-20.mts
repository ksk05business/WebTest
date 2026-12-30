// 玉手箱「言語」の趣旨判定に、追加20長文（長文1〜20、各4設問=80問）を投入するパーサースクリプト。
// ソース:
//   C:\Users\Keisuke Fukui\Downloads\玉手箱_趣旨判定_練習問題40問_10長文.md（長文1〜10）
//   C:\Users\Keisuke Fukui\Downloads\玉手箱_趣旨判定_練習問題40問_10長文_パート2.md（長文11〜20）
// → category: tamatebako_verbal, sub_category: 趣旨判定（IMAGES形式）
//
// GAB形式論理読解の追加時と同じ変換が必要: ソースは「1長文=4設問をまとめて1問（A〜Dの複合回答から
// 1つ選ぶ）」形式だが、既存DBの実データは「1設問=1行、選択肢は常に固定3択」形式（passage_group_idで
// 束ねる）。既存実データの選択肢文言に合わせて投入する:
//   A. 筆者が一番訴えたいこと（趣旨）が述べられている
//   B. 本文に書かれているが、一番訴えたいことではない
//   C. 本文には関係ないことが書かれている
// （ソース内の判定基準A/B/Cの定義と実質的に同一）。
//
// ソースの解説文は「(1)は…ためB。(2)は…ためA。(3)は…ためC。(4)は…ためC。」という、GAB論理読解の
// 追加時（「設問Nは…(A)。」形式）とは微妙に異なる書式（記号が括弧なしで「ため」の直後）だが、
// 同様に正規表現で分解すれば選択肢の複合回答・正解行を一切パースせずに各設問の正解と専用解説文が
// 手に入る。抽出した解説文には記号参照が残らないため、3択シャッフル後の書き換えは不要。
//
// 実行: node scripts/seed-tamatebako-verbal-shushi-hantei-20.mts
// → scripts/seed_tamatebako_verbal_shushi_hantei_20.json を生成（コミットしない）。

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
  const part1 = parseFile("C:\\Users\\Keisuke Fukui\\Downloads\\玉手箱_趣旨判定_練習問題40問_10長文.md", 16001);
  const part2 = parseFile(
    "C:\\Users\\Keisuke Fukui\\Downloads\\玉手箱_趣旨判定_練習問題40問_10長文_パート2.md",
    16011
  );
  const all = [...part1, ...part2];

  console.log(`Built ${all.length} questions total across ${all.length / 4} passages.`);
  writeFileSync(
    new URL("./seed_tamatebako_verbal_shushi_hantei_20.json", import.meta.url),
    JSON.stringify({ questions: all }, null, 2)
  );
  console.log("Wrote scripts/seed_tamatebako_verbal_shushi_hantei_20.json");
}

main();
