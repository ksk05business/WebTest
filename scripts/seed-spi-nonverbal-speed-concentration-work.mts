// SPI非言語「速さ・時間・距離」「濃度算」「仕事算」に追加問題を投入するためのパーサースクリプト。
// ソース:
//   C:\Users\Keisuke Fukui\Downloads\SPI_速度算_追加26問.md   (第21〜46問, 26問)
//   C:\Users\Keisuke Fukui\Downloads\SPI_濃度計算_追加26問.md (第21〜46問, 26問)
//   C:\Users\Keisuke Fukui\Downloads\SPI_仕事算_追加16問.md   (第31〜46問, 16問)
// 3ファイルとも正解が A,B,C,D,E,A,B,C,D,E... と機械的に循環する極端な偏りがあったため、
// 設問ごとに5択をシャッフルしてから投入する。解説文は選択肢記号（A〜E）を参照せず、
// 計算過程と最終的な数値のみで完結しているため、シャッフル後の解説文書き換えは不要
// （scripts/seed-spi-nonverbal-ratio-36.mtsと同じ方式）。
//
// 実行: node scripts/seed-spi-nonverbal-speed-concentration-work.mts
// → scripts/seed_spi_nonverbal_{speed,concentration,work}.json を生成（コミットしない）。

import { readFileSync, writeFileSync } from "node:fs";

const LETTERS = ["A", "B", "C", "D", "E"] as const;

const SOURCES: { srcPath: string; subCategory: string; outName: string }[] = [
  {
    srcPath: "C:\\Users\\Keisuke Fukui\\Downloads\\SPI_速度算_追加26問.md",
    subCategory: "速さ・時間・距離",
    outName: "seed_spi_nonverbal_speed.json",
  },
  {
    srcPath: "C:\\Users\\Keisuke Fukui\\Downloads\\SPI_濃度計算_追加26問.md",
    subCategory: "濃度算",
    outName: "seed_spi_nonverbal_concentration.json",
  },
  {
    srcPath: "C:\\Users\\Keisuke Fukui\\Downloads\\SPI_仕事算_追加16問.md",
    subCategory: "仕事算",
    outName: "seed_spi_nonverbal_work.json",
  },
];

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

const blockRe =
  /^\n([\s\S]+?)\n\n\*\*選択肢\*\*\n(.+)\n\n<details>\n<summary>.*<\/summary>\n\n\*\*正解：([A-E])\*\*\n\n([\s\S]+?)\n\n<\/details>/;

function parseFile(srcPath: string, subCategory: string): Question[] {
  const raw = "\n" + readFileSync(srcPath, "utf-8");
  const parts = raw.split(/\n## 第(\d+)問\n/);
  const blocks: { num: string; text: string }[] = [];
  for (let i = 1; i < parts.length; i += 2) {
    blocks.push({ num: parts[i], text: parts[i + 1] });
  }
  console.log(`[${subCategory}] Found ${blocks.length} question blocks.`);

  const questions: Question[] = [];
  for (const block of blocks) {
    const { num, text } = block;
    const m = text.match(blockRe);
    if (!m) throw new Error(`[${subCategory}] 第${num}問: block did not match expected format:\n${text}`);
    const [, questionText, optionsLine, correctLetter, explanationText] = m;

    const rawOptions = optionsLine
      .split("　")
      .map((s) => s.trim())
      .filter(Boolean);
    if (rawOptions.length !== 5) {
      throw new Error(`[${subCategory}] 第${num}問: expected 5 options, got ${rawOptions.length}: ${optionsLine}`);
    }
    const parsed = rawOptions.map((opt) => {
      const om = opt.match(/^([A-E])：(.+)$/);
      if (!om) throw new Error(`[${subCategory}] 第${num}問: bad option "${opt}"`);
      return { letter: om[1], text: om[2] };
    });

    const correctOldIdx = LETTERS.indexOf(correctLetter as (typeof LETTERS)[number]);
    if (correctOldIdx === -1) throw new Error(`[${subCategory}] 第${num}問: bad correct letter "${correctLetter}"`);
    if (parsed[correctOldIdx].letter !== correctLetter) {
      throw new Error(`[${subCategory}] 第${num}問: option order mismatch at index ${correctOldIdx}`);
    }
    const correctText = parsed[correctOldIdx].text;

    const tagged = parsed.map((o) => ({ text: o.text, isCorrect: o.text === correctText }));
    if (tagged.filter((t) => t.isCorrect).length !== 1) {
      throw new Error(`[${subCategory}] 第${num}問: could not uniquely identify correct option text "${correctText}"`);
    }
    const shuffled = shuffle(tagged);
    const newCorrectIdx = shuffled.findIndex((o) => o.isCorrect);

    const uniqueTexts = new Set(shuffled.map((o) => o.text));
    if (uniqueTexts.size !== shuffled.length) {
      throw new Error(`[${subCategory}] 第${num}問: duplicate option text after shuffle`);
    }

    questions.push({
      category: "non_verbal",
      subCategory,
      questionText: questionText.trim(),
      options: shuffled.map((o) => o.text),
      correctAnswer: newCorrectIdx,
      explanation: [explanationText.trim()],
      difficulty: 3,
      status: "published",
      originalityNote: "オリジナルで作成した文章題（既存の書籍・問題集からの引用なし）。",
    });
  }
  return questions;
}

function main() {
  for (const src of SOURCES) {
    const questions = parseFile(src.srcPath, src.subCategory);
    console.log(`[${src.subCategory}] Built ${questions.length} questions.`);
    const dist: Record<number, number> = {};
    questions.forEach((q) => (dist[q.correctAnswer] = (dist[q.correctAnswer] ?? 0) + 1));
    console.log(`[${src.subCategory}] correct_answer distribution:`, dist);

    writeFileSync(
      new URL(`./${src.outName}`, import.meta.url),
      JSON.stringify({ questions }, null, 2)
    );
    console.log(`Wrote scripts/${src.outName}`);
  }
}

main();
