// SPI「構造的把握力・文章の構造化」に、追加40問（PDF: SPI_bunsho_kouzouka_40mon.pdf を
// scripts/_src_spi_bunsho_kouzouka.md へ書き起こしたもの）を投入するためのパーサースクリプト。
// 元データは「Aグループ2問／Bグループ3問」の正解の組み合わせが「アとエ」「イとエ」の2パターンに
// 極端に偏っていた（エが必ず正解グループに含まれる）ため、設問ごとにア〜オの5項目をシャッフルして
// 再ラベリングし、10通りの組み合わせ（アとイ〜エとオ）の中で正解の位置が均等に分布するようにする。
// 解説文はテンプレート化されており（「X、Y、Zは...Bグループです。AとBは...Aグループとなります。」）、
// 固有名詞化された文言部分（推測表現の引用等）はラベルに依存しないため、シャッフル後の新ラベルで
// 「Bグループの3項目」「Aグループの2項目」のリスト部分だけを再構築し、それ以外の文言はそのまま
// 保持する。
//
// 実行: node scripts/seed-spi-structural-bunsho-kouzouka.mts
// → scripts/seed_spi_structural_bunsho_kouzouka.json を生成（コミットしない）。

import { readFileSync, writeFileSync } from "node:fs";

const SRC_PATH = new URL("./_src_spi_bunsho_kouzouka.md", import.meta.url);
const LETTERS = ["ア", "イ", "ウ", "エ", "オ"] as const;
const PAIR_INDICES: [number, number][] = [
  [0, 1], [0, 2], [0, 3], [0, 4],
  [1, 2], [1, 3], [1, 4],
  [2, 3], [2, 4],
  [3, 4],
];

function shuffleIndices(n: number): number[] {
  const arr = Array.from({ length: n }, (_, i) => i);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

type Question = {
  category: string;
  subCategory: string;
  title: null;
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
  const parts = raw.split(/\n## 問題(\d+)\n/);
  const blocks: { num: string; text: string }[] = [];
  for (let i = 1; i < parts.length; i += 2) {
    blocks.push({ num: parts[i], text: parts[i + 1] });
  }
  console.log(`Found ${blocks.length} question blocks.`);

  const explRe =
    /^((?:[アイウエオ]、){2}[アイウエオ])は(.+?Bグループです。)([アイウエオ]と[アイウエオ])は(.+?Aグループとなります。)([\s\S]*)$/;

  const allQuestions: Question[] = [];

  for (const block of blocks) {
    const { num, text } = block;

    const stmtRe = /^ア: (.+)\nイ: (.+)\nウ: (.+)\nエ: (.+)\nオ: (.+)\n正答: (.+)\n解説: ([\s\S]+?)\n*$/;
    const m = text.match(stmtRe);
    if (!m) throw new Error(`問題${num}: statement block did not match expected format`);
    const statements = [m[1], m[2], m[3], m[4], m[5]];
    const correctLabel = m[6].trim();
    const explanationRaw = m[7].trim();

    const correctOldIdx = correctLabel
      .split("と")
      .map((l) => LETTERS.indexOf(l.trim() as (typeof LETTERS)[number]));
    if (correctOldIdx.length !== 2 || correctOldIdx.some((i) => i === -1)) {
      throw new Error(`問題${num}: could not parse 正答 "${correctLabel}"`);
    }

    const em = explanationRaw.match(explRe);
    if (!em) throw new Error(`問題${num}: explanation did not match expected template:\n${explanationRaw}`);
    const bMid = em[2];
    const aMid = em[4];
    const rest = em[5];

    // シャッフル: 5項目の順序をランダムに入れ替え、新しいア〜オのラベルを再割り当てする
    const perm = shuffleIndices(5); // perm[newPos] = oldIndex
    const newStatements = perm.map((oldIdx) => statements[oldIdx]);
    const newCorrectIdx = perm
      .map((oldIdx, newPos) => (correctOldIdx.includes(oldIdx) ? newPos : -1))
      .filter((v) => v !== -1)
      .sort((a, b) => a - b);
    if (newCorrectIdx.length !== 2) throw new Error(`問題${num}: shuffle lost correct pair`);

    const correctPairKey = `${newCorrectIdx[0]},${newCorrectIdx[1]}`;
    const optionIdx = PAIR_INDICES.findIndex(([i, j]) => `${i},${j}` === correctPairKey);
    if (optionIdx === -1) throw new Error(`問題${num}: could not find option index for pair ${correctPairKey}`);

    const options = PAIR_INDICES.map(([i, j]) => `${LETTERS[i]}と${LETTERS[j]}`);

    const bGroupIdx = [0, 1, 2, 3, 4].filter((i) => !newCorrectIdx.includes(i));
    const newBLetters = bGroupIdx.map((i) => LETTERS[i]).join("、");
    const newALetters = newCorrectIdx.map((i) => LETTERS[i]).join("と");
    const explanation = `${newBLetters}は${bMid}${newALetters}は${aMid}${rest}`;

    const questionText = `次のア〜オを「文の構造」によってＡグループ（2つ）、Ｂグループ（3つ）に分類する時、Ａグループに分類されるものを2つ選びなさい。\n\nア ${newStatements[0]}\nイ ${newStatements[1]}\nウ ${newStatements[2]}\nエ ${newStatements[3]}\nオ ${newStatements[4]}`;

    allQuestions.push({
      category: "structural",
      subCategory: "文章の構造化",
      title: null,
      questionText,
      options,
      correctAnswer: optionIdx,
      explanation: [explanation],
      difficulty: 3,
      status: "published",
      originalityNote: "オリジナルで作成した文章題（既存の書籍・問題集からの引用なし）。",
    });
  }

  console.log(`Built ${allQuestions.length} questions.`);
  const dist: Record<number, number> = {};
  allQuestions.forEach((q) => (dist[q.correctAnswer] = (dist[q.correctAnswer] ?? 0) + 1));
  console.log("correct_answer distribution:", dist);

  // options.length===10のため、5択(2〜5件)制限のあるPOST /api/admin/questionsは使えず、
  // schema.sqlのquestionsテーブルへ直接SQL INSERTする（既存の6択問題(id=289等)と同じ経路）。
  // ランダムに選んだ5問だけis_mock_only=1（模試専用）とし、残り35問は既定値0（練習問題）のまま。
  const mockIndices = new Set(shuffleIndices(allQuestions.length).slice(0, 5));
  console.log("mock-only indices (0-based):", [...mockIndices].sort((a, b) => a - b));

  const esc = (s: string) => s.replace(/'/g, "''");
  const statements = allQuestions.map((q, idx) => {
    const isMock = mockIndices.has(idx) ? 1 : 0;
    return `INSERT INTO questions (category, sub_category, title, question_text, options, correct_answer, explanation, difficulty, status, originality_note, is_mock_only)
VALUES ('${esc(q.category)}', '${esc(q.subCategory)}', NULL, '${esc(q.questionText)}', '${esc(JSON.stringify(q.options))}', ${q.correctAnswer}, '${esc(JSON.stringify(q.explanation))}', ${q.difficulty}, '${esc(q.status)}', '${esc(q.originalityNote)}', ${isMock});`;
  });

  writeFileSync(
    new URL("./seed_spi_structural_bunsho_kouzouka.sql", import.meta.url),
    statements.join("\n\n") + "\n"
  );
  console.log("Wrote scripts/seed_spi_structural_bunsho_kouzouka.sql");
}

main();
