// TG-WEB新型「言語」4単元（同義語・対義語／ことわざ／慣用句／四字熟語）に、それぞれ追加25問
// （問題51〜75）を投入するパーサースクリプト。
// ソース:
//   C:\Users\Keisuke Fukui\Downloads\言語問題_同義語反意語_追加25題(51-75).md
//   C:\Users\Keisuke Fukui\Downloads\言語問題_ことわざ_追加25題(51-75).md
//   C:\Users\Keisuke Fukui\Downloads\言語問題_慣用句_追加25題(51-75).md
//   C:\Users\Keisuke Fukui\Downloads\言語問題_四字熟語故事成語_追加25題(51-75).md
// → category: tgweb_new_verbal, sub_category: 同義語・対義語／ことわざ／慣用句／四字熟語
//
// 4ファイルとも同一の簡潔な1行形式（**問題N** 見出し\nA:...　B:...　C:...　D:...　E:...\n
// <details><summary>解答</summary>正解:X。解説文</details>）。既存DBデータの慣例に合わせ、
// 同義語・対義語ファイルは見出し文がそのまま設問文になる（「「X」の同義語として〜」を含む）が、
// ことわざ／慣用句／四字熟語ファイルは見出しが対象語句「X」のみのため、共通の指示文
// （「次のことわざの意味として、最も適切なものはどれか。」等）を先頭に付加する。
// 解説文中に選択肢記号（A〜E）への言及は無いため、シャッフル後の記号再マッピングは不要。
//
// 実行: node scripts/seed-tgweb-new-verbal-51-75.mts
// → scripts/seed_tgweb_new_verbal_51_75.json を生成（コミットしない）。

import { readFileSync, writeFileSync } from "node:fs";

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

type FileConfig = { path: string; subCategory: string; prefix: string | null };

const FILES: FileConfig[] = [
  {
    path: "C:\\Users\\Keisuke Fukui\\Downloads\\言語問題_同義語反意語_追加25題(51-75).md",
    subCategory: "同義語・対義語",
    prefix: null,
  },
  {
    path: "C:\\Users\\Keisuke Fukui\\Downloads\\言語問題_ことわざ_追加25題(51-75).md",
    subCategory: "ことわざ",
    prefix: "次のことわざの意味として、最も適切なものはどれか。\n\n",
  },
  {
    path: "C:\\Users\\Keisuke Fukui\\Downloads\\言語問題_慣用句_追加25題(51-75).md",
    subCategory: "慣用句",
    prefix: "次の慣用句の意味として、最も適切なものはどれか。\n\n",
  },
  {
    path: "C:\\Users\\Keisuke Fukui\\Downloads\\言語問題_四字熟語故事成語_追加25題(51-75).md",
    subCategory: "四字熟語",
    prefix: "次の四字熟語・故事成語の意味として、最も適切なものはどれか。\n\n",
  },
];

function parseFile(cfg: FileConfig): Question[] {
  const raw = "\n" + readFileSync(cfg.path, "utf-8");
  const parts = raw.split(/\n\*\*問題(\d+)\*\* /);
  const blocks: { num: string; text: string }[] = [];
  for (let i = 1; i < parts.length; i += 2) blocks.push({ num: parts[i], text: parts[i + 1] });
  console.log(`${cfg.path}: ${blocks.length} blocks`);

  const blockRe =
    /^(.+)\nA:(.+?)　B:(.+?)　C:(.+?)　D:(.+?)　E:(.+?)\n<details><summary>解答<\/summary>正解:([A-E])。(.+?)<\/details>/;

  const questions: Question[] = [];
  const dist: Record<number, number> = {};

  for (const block of blocks) {
    // 選択肢区切りが半角スペースになっている誤植がある場合に備えて正規化する。
    const normalized = block.text.replace(/[^\S\n]+(?=[A-E]:)/g, "　");
    const m = normalized.match(blockRe);
    if (!m) throw new Error(`問題${block.num}: block did not match expected format`);
    const [, stem, optA, optB, optC, optD, optE, correctLetter, explanation] = m;

    const options = [
      { letter: "A", text: optA.trim() },
      { letter: "B", text: optB.trim() },
      { letter: "C", text: optC.trim() },
      { letter: "D", text: optD.trim() },
      { letter: "E", text: optE.trim() },
    ];
    const correctOldIdx = LETTERS5.indexOf(correctLetter as (typeof LETTERS5)[number]);
    const correctText = options[correctOldIdx].text;

    const tagged = options.map((o) => ({ text: o.text, isCorrect: o.text === correctText }));
    const uniqueTexts = new Set(tagged.map((t) => t.text));
    if (uniqueTexts.size !== tagged.length) throw new Error(`問題${block.num}: duplicate option text`);
    const shuffled = shuffle(tagged);
    const newCorrectIdx = shuffled.findIndex((o) => o.isCorrect);
    dist[newCorrectIdx] = (dist[newCorrectIdx] ?? 0) + 1;

    questions.push({
      category: "tgweb_new_verbal",
      subCategory: cfg.subCategory,
      title: null,
      questionText: `${cfg.prefix ?? ""}${stem.trim()}`,
      options: shuffled.map((o) => o.text),
      correctAnswer: newCorrectIdx,
      explanation: [explanation.trim()],
      difficulty: 3,
      status: "published",
      originalityNote: "オリジナルで書き下ろした語彙問題（既存記事等からの引用なし）。",
    });
  }
  console.log("correct_answer distribution:", dist);
  return questions;
}

function main() {
  const all = FILES.flatMap(parseFile);
  console.log(`Built ${all.length} questions total.`);
  writeFileSync(
    new URL("./seed_tgweb_new_verbal_51_75.json", import.meta.url),
    JSON.stringify({ questions: all }, null, 2)
  );
  console.log("Wrote scripts/seed_tgweb_new_verbal_51_75.json");
}

main();
