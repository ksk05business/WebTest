// SPI非言語「分割払い」に追加問題13問を投入するためのパーサースクリプト。
// ソース: C:\Users\Keisuke Fukui\Downloads\SPI_分割払い_追加13問.md
// 元データは選択肢が4択（A〜D）で、正解がA,B,C,D,A,B,C,D...と機械的に循環する完全な規則性が
// あったため、設問ごとに4択をシャッフルしてから投入する。解説文は選択肢記号を参照せず計算過程と
// 最終的な分数のみで完結しているため、シャッフル後の解説文書き換えは不要
// （scripts/seed-spi-nonverbal-ratio-36.mtsと同じ方式）。
//
// 実行: node scripts/seed-spi-nonverbal-installment-13.mts
// → scripts/seed_spi_nonverbal_installment_13.json を生成（コミットしない）。

import { readFileSync, writeFileSync } from "node:fs";

const SRC_PATH = "C:\\Users\\Keisuke Fukui\\Downloads\\SPI_分割払い_追加13問.md";
const LETTERS = ["A", "B", "C", "D"] as const;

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
  questionText: string;
  options: string[];
  correctAnswer: number;
  explanation: string[];
  difficulty: number;
  status: string;
  originalityNote: string;
};

function main() {
  const raw = "\n" + readFileSync(SRC_PATH, "utf-8");
  const parts = raw.split(/\n## 第(\d+)問\n/);
  const blocks: { num: string; text: string }[] = [];
  for (let i = 1; i < parts.length; i += 2) {
    blocks.push({ num: parts[i], text: parts[i + 1] });
  }
  console.log(`Found ${blocks.length} question blocks.`);

  const blockRe =
    /^\n([\s\S]+?)\n\n\*\*選択肢\*\*\n(.+)\n\n<details>\n<summary>.*<\/summary>\n\n\*\*正解：([A-D])\*\*\n\n([\s\S]+?)\n\n<\/details>/;

  const allQuestions: Question[] = [];

  for (const block of blocks) {
    const { num, text } = block;
    const m = text.match(blockRe);
    if (!m) throw new Error(`第${num}問: block did not match expected format:\n${text}`);
    const [, questionText, optionsLine, correctLetter, explanationText] = m;

    const rawOptions = optionsLine
      .split("　")
      .map((s) => s.trim())
      .filter(Boolean);
    if (rawOptions.length !== 4) {
      throw new Error(`第${num}問: expected 4 options, got ${rawOptions.length}: ${optionsLine}`);
    }
    const parsed = rawOptions.map((opt) => {
      const om = opt.match(/^([A-D])：(.+)$/);
      if (!om) throw new Error(`第${num}問: bad option "${opt}"`);
      return { letter: om[1], text: om[2] };
    });

    const correctOldIdx = LETTERS.indexOf(correctLetter as (typeof LETTERS)[number]);
    if (correctOldIdx === -1) throw new Error(`第${num}問: bad correct letter "${correctLetter}"`);
    if (parsed[correctOldIdx].letter !== correctLetter) {
      throw new Error(`第${num}問: option order mismatch at index ${correctOldIdx}`);
    }
    const correctText = parsed[correctOldIdx].text;

    const tagged = parsed.map((o) => ({ text: o.text, isCorrect: o.text === correctText }));
    if (tagged.filter((t) => t.isCorrect).length !== 1) {
      throw new Error(`第${num}問: could not uniquely identify correct option text "${correctText}"`);
    }
    const shuffled = shuffle(tagged);
    const newCorrectIdx = shuffled.findIndex((o) => o.isCorrect);

    const uniqueTexts = new Set(shuffled.map((o) => o.text));
    if (uniqueTexts.size !== shuffled.length) {
      throw new Error(`第${num}問: duplicate option text after shuffle`);
    }

    allQuestions.push({
      category: "non_verbal",
      subCategory: "分割払い",
      questionText: questionText.trim(),
      options: shuffled.map((o) => o.text),
      correctAnswer: newCorrectIdx,
      explanation: [explanationText.trim()],
      difficulty: 3,
      status: "published",
      originalityNote: "オリジナルで作成した文章題（既存の書籍・問題集からの引用なし）。",
    });
  }

  console.log(`Built ${allQuestions.length} questions.`);
  const dist: Record<number, number> = {};
  allQuestions.forEach((q) => (dist[q.correctAnswer] = (dist[q.correctAnswer] ?? 0) + 1));
  console.log("correct_answer distribution:", dist);

  writeFileSync(
    new URL("./seed_spi_nonverbal_installment_13.json", import.meta.url),
    JSON.stringify({ questions: allQuestions }, null, 2)
  );
  console.log("Wrote scripts/seed_spi_nonverbal_installment_13.json");
}

main();
