// SPI非言語「場合の数・確率」に追加問題22問（場合の数11問＋確率11問）を投入するための
// パーサースクリプト。
// ソース: C:\Users\Keisuke Fukui\Downloads\SPI非言語_場合の数と確率_追加22問.md
// 元データは正解が特定の記号に極端に偏っていた（確率パートは11問中8問がA）ため、
// 設問ごとに5択をシャッフルしてから投入する。解説文は選択肢記号（A〜E）を参照せず、
// 計算過程と最終的な数値のみで完結しているため、シャッフル後の解説文書き換えは不要
// （scripts/seed-spi-nonverbal-ratio-36.mtsと同じ方式）。
// 各設問には「順列（役職の割り当て）」等の見出しがあるため、questions.titleとして保存する。
//
// 実行: node scripts/seed-spi-nonverbal-probability-22.mts
// → scripts/seed_spi_nonverbal_probability_22.json を生成（コミットしない）。

import { readFileSync, writeFileSync } from "node:fs";

const SRC_PATH = "C:\\Users\\Keisuke Fukui\\Downloads\\SPI非言語_場合の数と確率_追加22問.md";
const LETTERS = ["A", "B", "C", "D", "E"] as const;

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
};

function main() {
  const raw = readFileSync(SRC_PATH, "utf-8");

  const blockRe =
    /## \d+\. (.+)\n(.+)\n\n\*\*選択肢\*\*\n(.+)\n\n<details>\n<summary>.*<\/summary>\n\n\*\*正解：([A-E])\*\*\n\n([\s\S]+?)\n\n<\/details>/g;

  const allQuestions: Question[] = [];
  let matchCount = 0;

  for (const m of raw.matchAll(blockRe)) {
    matchCount++;
    const [, title, questionText, optionsLine, correctLetter, explanationText] = m;

    const rawOptions = optionsLine
      .split("　")
      .map((s) => s.trim())
      .filter(Boolean);
    if (rawOptions.length !== 5) {
      throw new Error(`${title}: expected 5 options, got ${rawOptions.length}: ${optionsLine}`);
    }
    const parsed = rawOptions.map((opt) => {
      const om = opt.match(/^([A-E])：(.+)$/);
      if (!om) throw new Error(`${title}: bad option "${opt}"`);
      return { letter: om[1], text: om[2] };
    });

    const correctOldIdx = LETTERS.indexOf(correctLetter as (typeof LETTERS)[number]);
    if (correctOldIdx === -1) throw new Error(`${title}: bad correct letter "${correctLetter}"`);
    if (parsed[correctOldIdx].letter !== correctLetter) {
      throw new Error(`${title}: option order mismatch at index ${correctOldIdx}`);
    }
    const correctText = parsed[correctOldIdx].text;

    const tagged = parsed.map((o) => ({ text: o.text, isCorrect: o.text === correctText }));
    if (tagged.filter((t) => t.isCorrect).length !== 1) {
      throw new Error(`${title}: could not uniquely identify correct option text "${correctText}"`);
    }
    const shuffled = shuffle(tagged);
    const newCorrectIdx = shuffled.findIndex((o) => o.isCorrect);

    const uniqueTexts = new Set(shuffled.map((o) => o.text));
    if (uniqueTexts.size !== shuffled.length) {
      throw new Error(`${title}: duplicate option text after shuffle`);
    }

    allQuestions.push({
      category: "non_verbal",
      subCategory: "場合の数・確率",
      title,
      questionText: questionText.trim(),
      options: shuffled.map((o) => o.text),
      correctAnswer: newCorrectIdx,
      explanation: [explanationText.trim()],
      difficulty: 3,
      status: "published",
      originalityNote: "オリジナルで作成した文章題（既存の書籍・問題集からの引用なし）。",
    });
  }

  console.log(`Matched ${matchCount} question blocks.`);
  console.log(`Built ${allQuestions.length} questions.`);
  const dist: Record<number, number> = {};
  allQuestions.forEach((q) => (dist[q.correctAnswer] = (dist[q.correctAnswer] ?? 0) + 1));
  console.log("correct_answer distribution:", dist);

  writeFileSync(
    new URL("./seed_spi_nonverbal_probability_22.json", import.meta.url),
    JSON.stringify({ questions: allQuestions }, null, 2)
  );
  console.log("Wrote scripts/seed_spi_nonverbal_probability_22.json");
}

main();
