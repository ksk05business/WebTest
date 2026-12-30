// TG-WEB従来型「空欄補充」に追加50問（問題51〜100、難易度アップ版）を投入するパーサースクリプト。
// ソース: C:\Users\Keisuke Fukui\Downloads\TGWEB_空欄補充問題_難易度アップ50題(51-100).md
// → category: tgweb_traditional_verbal, sub_category: 空欄補充
//
// 既存データ（40問）と同じ形式: 【　】を含む1段落の文章＋5択の穴埋め選択肢。
// 選択肢の順序をシャッフルし、正解の選択肢テキストで新しいインデックスを特定する
// （解説文には選択肢記号への言及があるため、シャッフル後の新記号に置き換える）。
//
// 実行: node scripts/seed-tgweb-fillblank-51-100.mts
// → scripts/seed_tgweb_fillblank_51_100.json を生成（コミットしない）。

import { readFileSync, writeFileSync } from "node:fs";

const SRC = "C:\\Users\\Keisuke Fukui\\Downloads\\TGWEB_空欄補充問題_難易度アップ50題(51-100).md";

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
    /(.+)\n\n選択肢\n(.+)\n\n<details><summary>解答・解説を見る<\/summary>\n\n正解:([A-E])\n\n([\s\S]+?)\n\n<\/details>\n\n---/;

  const questions: Question[] = [];
  const dist: Record<number, number> = {};

  for (const block of blocks) {
    const m = block.text.match(blockRe);
    if (!m) throw new Error(`問題${block.num}: block did not match expected format`);
    const [, passage, optionsLine, correctLetter, explanationRaw] = m;

    if (!passage.includes("【　】")) {
      throw new Error(`問題${block.num}: passage does not contain 【　】`);
    }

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
    const explTemplate = `よって、正解は${correctLetter}となる。`;
    if (!explanationRaw.includes(explTemplate)) {
      throw new Error(`問題${block.num}: expected explanation template not found`);
    }
    const explanation = explanationRaw.replace(explTemplate, `よって、正解は${newLetter}となる。`);

    questions.push({
      category: "tgweb_traditional_verbal",
      subCategory: "空欄補充",
      title: null,
      questionText: `次の文章中の【　】に入る言葉として、最も適切なものはどれか。\n\n${passage.trim()}`,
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
    new URL("./seed_tgweb_fillblank_51_100.json", import.meta.url),
    JSON.stringify({ questions }, null, 2)
  );
  console.log("Wrote scripts/seed_tgweb_fillblank_51_100.json");
}

main();
