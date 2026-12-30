// SPI非言語「資料の読み取り」にオリジナル問題27問（表を伴う設問、9パターン×3問）を投入するための
// パーサースクリプト。
// ソース: C:\Users\Keisuke Fukui\Downloads\SPI非言語_資料の読み取りオリジナル27問.md
// 元データは正解がCに極端に偏っていた（27問中25問がC）ため、設問ごとに5択をシャッフルしてから
// 投入する。解説文は選択肢記号（A〜E）ではなく具体的な数値・店舗名等で正解を説明しているため、
// シャッフル後の解説文書き換えは不要（scripts/seed-spi-nonverbal-ratio-36.mtsと同じ方式）。
// 各問題の表（Markdownテーブル）はquestions.tables_jsonへ、表以外の文章はquestion_textへ格納する
// （既存の資料の読み取り問題と同じ形式）。
//
// 実行: node scripts/seed-spi-nonverbal-data-reading-27.mts
// → scripts/seed_spi_nonverbal_data_reading_27.json を生成（コミットしない）。

import { readFileSync, writeFileSync } from "node:fs";

const SRC_PATH = "C:\\Users\\Keisuke Fukui\\Downloads\\SPI非言語_資料の読み取りオリジナル27問.md";
const LETTERS = ["A", "B", "C", "D", "E"] as const;

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function parseMarkdownTable(tableText: string): { headers: string[]; rows: string[][] } {
  const lines = tableText
    .trim()
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  const parseRow = (line: string) =>
    line
      .split("|")
      .slice(1, -1)
      .map((c) => c.trim());
  const headers = parseRow(lines[0]);
  const rows = lines.slice(2).map(parseRow);
  return { headers, rows };
}

type Question = {
  category: string;
  subCategory: string;
  questionText: string;
  // POST /api/admin/questions は "tables"（テーブルオブジェクト配列そのもの）を受け取り、
  // サーバー側でJSON.stringifyしてtables_jsonへ保存する（tablesJsonという文字列フィールドは存在しない）。
  tables: { headers: string[]; rows: string[][] }[] | null;
  options: string[];
  correctAnswer: number;
  explanation: string[];
  difficulty: number;
  status: string;
  originalityNote: string;
};

function main() {
  const raw = "\n" + readFileSync(SRC_PATH, "utf-8");
  const parts = raw.split(/\n### 問題(\d+)\n/);
  const blocks: { num: string; text: string }[] = [];
  for (let i = 1; i < parts.length; i += 2) {
    blocks.push({ num: parts[i], text: parts[i + 1] });
  }
  console.log(`Found ${blocks.length} question blocks.`);

  const tableBlockRe =
    /^([\s\S]+?)\n\n((?:\|.*\|\n)+)\n([\s\S]+?)\n\n\*\*選択肢\*\*\n(.+)\n\n\*\*正解：([A-E])\*\*\n\n\*\*解説\*\*\n([\s\S]+?)(?=\n\n---|\n\n##|$)/;
  // パターン⑨（問題25〜27）は表を伴わない文章のみの問題のため、表なし用のパターンにも対応する。
  const noTableBlockRe =
    /^([\s\S]+?)\n\n\*\*選択肢\*\*\n(.+)\n\n\*\*正解：([A-E])\*\*\n\n\*\*解説\*\*\n([\s\S]+?)(?=\n\n---|\n\n##|$)/;

  const allQuestions: Question[] = [];

  for (const block of blocks) {
    const { num, text } = block;
    const tableMatch = text.match(tableBlockRe);

    let questionText: string;
    let tables: { headers: string[]; rows: string[][] }[] | null;
    let optionsLine: string;
    let correctLetter: string;
    let explanationText: string;

    if (tableMatch) {
      const [, intro, tableText, questionParagraph, opts, letter, expl] = tableMatch;
      const table = parseMarkdownTable(tableText);
      questionText = `${intro.trim()}\n\n${questionParagraph.trim()}`;
      tables = [table];
      optionsLine = opts;
      correctLetter = letter;
      explanationText = expl;
    } else {
      const noTableMatch = text.match(noTableBlockRe);
      if (!noTableMatch) throw new Error(`問題${num}: block did not match expected format:\n${text}`);
      const [, intro, opts, letter, expl] = noTableMatch;
      questionText = intro.trim();
      tables = null;
      optionsLine = opts;
      correctLetter = letter;
      explanationText = expl;
    }

    const rawOptions = optionsLine
      .split("　")
      .map((s) => s.trim())
      .filter(Boolean);
    if (rawOptions.length !== 5) {
      throw new Error(`問題${num}: expected 5 options, got ${rawOptions.length}: ${optionsLine}`);
    }
    const parsed = rawOptions.map((opt) => {
      const om = opt.match(/^([A-E])：(.+)$/);
      if (!om) throw new Error(`問題${num}: bad option "${opt}"`);
      return { letter: om[1], text: om[2] };
    });

    const correctOldIdx = LETTERS.indexOf(correctLetter as (typeof LETTERS)[number]);
    if (correctOldIdx === -1) throw new Error(`問題${num}: bad correct letter "${correctLetter}"`);
    if (parsed[correctOldIdx].letter !== correctLetter) {
      throw new Error(`問題${num}: option order mismatch at index ${correctOldIdx}`);
    }
    const correctText = parsed[correctOldIdx].text;

    const tagged = parsed.map((o) => ({ text: o.text, isCorrect: o.text === correctText }));
    if (tagged.filter((t) => t.isCorrect).length !== 1) {
      throw new Error(`問題${num}: could not uniquely identify correct option text "${correctText}"`);
    }
    const shuffled = shuffle(tagged);
    const newCorrectIdx = shuffled.findIndex((o) => o.isCorrect);

    const uniqueTexts = new Set(shuffled.map((o) => o.text));
    if (uniqueTexts.size !== shuffled.length) {
      throw new Error(`問題${num}: duplicate option text after shuffle`);
    }

    const explanationLines = explanationText
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);

    allQuestions.push({
      category: "non_verbal",
      subCategory: "資料の読み取り",
      questionText,
      tables,
      options: shuffled.map((o) => o.text),
      correctAnswer: newCorrectIdx,
      explanation: explanationLines,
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
    new URL("./seed_spi_nonverbal_data_reading_27.json", import.meta.url),
    JSON.stringify({ questions: allQuestions }, null, 2)
  );
  console.log("Wrote scripts/seed_spi_nonverbal_data_reading_27.json");
}

main();
