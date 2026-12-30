// 玉手箱「英語」の2単元に追加長文を投入するためのパーサースクリプト。
// ソース:
//   C:\Users\Keisuke Fukui\Downloads\玉手箱_論理的読解_問題集_Part3.md
//     → category: tamatebako_english, sub_category: 論理的読解（GAB形式）（長文31〜39、9長文×3問=27問）
//   C:\Users\Keisuke Fukui\Downloads\tamatebako_reading_comprehension_31-39.md
//     → category: tamatebako_english, sub_category: 長文読解（IMAGES形式）（問題31〜39、9長文×3問=27問）
//
// 論理的読解（GAB形式）は選択肢が常に固定3択["TRUE","UNTRUE","CANNOT SAY"]（既存DBの実データ通り、
// 日本語の補足無し）で、正解が問1=A・問2=B・問3=C に強く偏っているためシャッフルする。解説は
// ソース側で「正解は **X. LABEL** です。」という記号付き接頭辞が付いているが、既存DBの実データには
// この接頭辞が無い（本文引用からそのまま始まる）ため、接頭辞を削除するだけでシャッフル後も
// そのまま使える（LABEL自体はcontent一致で選ばれるため書き換え不要）。
//
// 長文読解（IMAGES形式）は5択で選択肢テキストが問題ごとに異なり、正解が問2=A・問3=Bに完全に
// 偏っているためシャッフルする。解説は「**Q1 正解: A**」という記号行と本文引用の説明が別行に
// 分かれており、記号行を丸ごと除去するだけでシャッフル後も解説の書き換えが不要（既存DBの実データと
// 同じ、記号を含まない引用のみの解説スタイルに合わせる）。ソース内、長文36のみ選択肢見出しが
// 「Choices」（他は「選択肢」）と表記ゆれがあるため両対応させる。
//
// 実行: node scripts/seed-tamatebako-english-batch2.mts
// → scripts/seed_tamatebako_english_logic_31_39.json
// → scripts/seed_tamatebako_english_summary_31_39.json
// を生成（コミットしない）。

import { readFileSync, writeFileSync } from "node:fs";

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

const LETTERS3 = ["A", "B", "C"] as const;
const LETTERS5 = ["A", "B", "C", "D", "E"] as const;
const GAB_OPTIONS = ["TRUE", "UNTRUE", "CANNOT SAY"];

// ================= 論理的読解（GAB形式）Part3 =================
function buildGabLogic(): Question[] {
  const SRC = "C:\\Users\\Keisuke Fukui\\Downloads\\玉手箱_論理的読解_問題集_Part3.md";
  const raw = "\n" + readFileSync(SRC, "utf-8");
  const parts = raw.split(/\n## 長文(\d+)：(.+)\n/);
  const blocks: { num: string; title: string; text: string }[] = [];
  for (let i = 1; i < parts.length; i += 3) blocks.push({ num: parts[i], title: parts[i + 1], text: parts[i + 2] });
  console.log(`論理的読解Part3: ${blocks.length} blocks`);

  const blockRe =
    /^\n\*\*本文：\*\*\n(.+)\n\n\*\*設問1：\*\* (.+)\n正解は \*\*([A-C])\.[^*]*\*\* です。(.+)\n\n\*\*設問2：\*\* (.+)\n正解は \*\*([A-C])\.[^*]*\*\* です。(.+)\n\n\*\*設問3：\*\* (.+)\n正解は \*\*([A-C])\.[^*]*\*\* です。(.+)\n\n---/;

  const questions: Question[] = [];
  const dist: Record<number, number> = {};
  let groupId = 13101;

  for (const block of blocks) {
    const m = (block.text + "\n\n---").match(blockRe);
    if (!m) throw new Error(`長文${block.num}: block did not match expected format`);
    const [
      ,
      passage,
      stem1,
      letter1,
      expl1,
      stem2,
      letter2,
      expl2,
      stem3,
      letter3,
      expl3,
    ] = m;

    const stems = [stem1, stem2, stem3];
    const letters = [letter1, letter2, letter3];
    const expls = [expl1, expl2, expl3];
    const gId = groupId++;

    for (let i = 0; i < 3; i++) {
      const correctOldIdx = LETTERS3.indexOf(letters[i] as (typeof LETTERS3)[number]);
      const correctText = GAB_OPTIONS[correctOldIdx];
      const tagged = GAB_OPTIONS.map((o) => ({ text: o, isCorrect: o === correctText }));
      const shuffled = shuffle(tagged);
      const newCorrectIdx = shuffled.findIndex((o) => o.isCorrect);
      dist[newCorrectIdx] = (dist[newCorrectIdx] ?? 0) + 1;

      questions.push({
        category: "tamatebako_english",
        subCategory: "論理的読解（GAB形式）",
        title: block.title.trim(),
        questionText: `${passage.trim()}\n\n【設問】\n${stems[i].trim()}`,
        options: shuffled.map((o) => o.text),
        correctAnswer: newCorrectIdx,
        explanation: [expls[i].trim()],
        difficulty: 3,
        status: "published",
        originalityNote: "オリジナルで書き下ろした文章題（既存記事等からの引用なし）。",
        passageGroupId: gId,
      });
    }
  }
  console.log("論理的読解Part3 correct_answer distribution:", dist);
  return questions;
}

// ================= 長文読解（IMAGES形式）追加分 =================
const SUMMARY_TITLES: Record<string, string> = {
  "31": "Wagyu Beef",
  "32": "Belfast Linen Industry",
  "33": "Matryoshka Dolls",
  "34": "Greek Olive Oil",
  "35": "Thai Silk",
  "36": "Norwegian Salmon Farming",
  "37": "Cuban Cigars",
  "38": "Mongolian Ger",
  "39": "Peruvian Pisco",
};

function buildImagesSummary(): Question[] {
  const SRC = "C:\\Users\\Keisuke Fukui\\Downloads\\tamatebako_reading_comprehension_31-39.md";
  const raw = "\n" + readFileSync(SRC, "utf-8");
  const parts = raw.split(/\n## 問題(\d+)\n/);
  const blocks: { num: string; text: string }[] = [];
  for (let i = 1; i < parts.length; i += 2) blocks.push({ num: parts[i], text: parts[i + 1] });
  console.log(`長文読解IMAGES: ${blocks.length} blocks`);

  const blockRe =
    /^\n\*\*Read the passage and answer the questions\.\*\*\n\n([\s\S]+?)\n\nExcerpt adapted from .+\n\n\*\*Q1: (.+)\*\*\n\n(?:選択肢|Choices)\n(- [\s\S]+?)\n\n\*\*Q2: (.+)\*\*\n\n(?:選択肢|Choices)\n(- [\s\S]+?)\n\n\*\*Q3: (.+)\*\*\n\n(?:選択肢|Choices)\n(- [\s\S]+?)\n\n### 解答・解説\n\n\*\*Q1 正解: ([A-E])\*\*\n(.+)\n\n\*\*Q2 正解: ([A-E])\*\*\n(.+)\n\n\*\*Q3 正解: ([A-E])\*\*\n(.+)\n\n---/;

  function parseOptions(block: string, label: string): { letter: string; text: string }[] {
    const lines = block.split("\n").map((l) => l.trim()).filter(Boolean);
    if (lines.length !== 5) throw new Error(`${label}: expected 5 options, got ${lines.length}`);
    return lines.map((line) => {
      const m2 = line.match(/^- ([A-E]): (.+)$/);
      if (!m2) throw new Error(`${label}: bad option line "${line}"`);
      return { letter: m2[1], text: m2[2] };
    });
  }

  const questions: Question[] = [];
  const dist: Record<number, number> = {};
  let groupId = 14101;

  for (const block of blocks) {
    const m = (block.text + "\n\n---").match(blockRe);
    if (!m) throw new Error(`問題${block.num}: block did not match expected format`);
    const [
      ,
      passage,
      stem1,
      optsBlock1,
      stem2,
      optsBlock2,
      stem3,
      optsBlock3,
      letter1,
      expl1,
      letter2,
      expl2,
      letter3,
      expl3,
    ] = m;

    const title = SUMMARY_TITLES[block.num];
    if (!title) throw new Error(`問題${block.num}: no title mapping defined`);
    const gId = groupId++;

    const stems = [stem1, stem2, stem3];
    const optBlocks = [optsBlock1, optsBlock2, optsBlock3];
    const letters = [letter1, letter2, letter3];
    const expls = [expl1, expl2, expl3];

    for (let i = 0; i < 3; i++) {
      const options = parseOptions(optBlocks[i], `問題${block.num} Q${i + 1}`);
      const correctOldIdx = LETTERS5.indexOf(letters[i] as (typeof LETTERS5)[number]);
      if (options[correctOldIdx].letter !== letters[i]) {
        throw new Error(`問題${block.num} Q${i + 1}: option order mismatch`);
      }
      const correctText = options[correctOldIdx].text;
      const tagged = options.map((o) => ({ text: o.text, isCorrect: o.text === correctText }));
      const uniqueTexts = new Set(tagged.map((t) => t.text));
      if (uniqueTexts.size !== tagged.length) {
        throw new Error(`問題${block.num} Q${i + 1}: duplicate option text`);
      }
      const shuffled = shuffle(tagged);
      const newCorrectIdx = shuffled.findIndex((o) => o.isCorrect);
      dist[newCorrectIdx] = (dist[newCorrectIdx] ?? 0) + 1;

      questions.push({
        category: "tamatebako_english",
        subCategory: "長文読解（IMAGES形式）",
        title,
        questionText: `${passage.trim()}\n\n【設問】\n${stems[i].trim()}`,
        options: shuffled.map((o) => o.text),
        correctAnswer: newCorrectIdx,
        explanation: [expls[i].trim()],
        difficulty: 3,
        status: "published",
        originalityNote: "オリジナルで書き下ろした文章題（既存記事等からの引用なし）。",
        passageGroupId: gId,
      });
    }
  }
  console.log("長文読解IMAGES correct_answer distribution:", dist);
  return questions;
}

function main() {
  const gab = buildGabLogic();
  const images = buildImagesSummary();

  writeFileSync(
    new URL("./seed_tamatebako_english_logic_31_39.json", import.meta.url),
    JSON.stringify({ questions: gab }, null, 2)
  );
  writeFileSync(
    new URL("./seed_tamatebako_english_summary_31_39.json", import.meta.url),
    JSON.stringify({ questions: images }, null, 2)
  );
  console.log(`Wrote 論理的読解(${gab.length}), 長文読解IMAGES(${images.length})`);
}

main();
