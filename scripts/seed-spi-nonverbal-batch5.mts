// SPI「非言語」に、ユーザー提供の3ファイル（Downloads配下、各10問・第47〜56問）を投入するパーサー。
// → category: non_verbal
//   SPI_速度算_追加10問.md   → sub_category: 速さ・時間・距離
//   SPI_濃度計算_追加10問.md → sub_category: 濃度算
//   SPI_仕事算_追加10問.md   → sub_category: 仕事算
//
// 各ファイルは「## 第NN問」ごとに、問題文＋「**選択肢**」（A：〜　B：〜...の1行）＋
// <details>内に「**正解：X**」と解説、という共通構成。解説は①②③…の番号付きステップ、または
// 空行区切りの複数段落、または改行のみ区切りの複数行のいずれかで書かれているため、以下の方針で
// 既存DBの解説（explanation配列、1ステップ=1要素）の粒度に近づける:
//   1. 空行で段落分割する。
//   2. 段落が1つしかなく複数行から成る場合（仕事算の番号無し解説に多い）は、行単位に分割し直す。
//   3. 各段落の先頭にある①〜⑨の丸数字は除去し、段落内の複数行は連結する。
//   4. 最後の段落が「よって」で始まる結論のみの段落なら、直前の段落へ連結して1つにまとめる。
//
// 管理者用問題追加API（POST /api/admin/questions）に送るJSONペイロードを生成するだけに留める。
// 実行: node scripts/seed-spi-nonverbal-batch5.mts
// → scripts/seed_spi_nonverbal_batch5.json を生成（コミットしない）。

import { readFileSync, writeFileSync } from "node:fs";

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const SOURCES: { path: string; subCategory: string }[] = [
  { path: "C:\\Users\\Keisuke Fukui\\Downloads\\SPI_速度算_追加10問.md", subCategory: "速さ・時間・距離" },
  { path: "C:\\Users\\Keisuke Fukui\\Downloads\\SPI_濃度計算_追加10問.md", subCategory: "濃度算" },
  { path: "C:\\Users\\Keisuke Fukui\\Downloads\\SPI_仕事算_追加10問.md", subCategory: "仕事算" },
];

const PREFACE_PATTERNS = [
  /^以下の問題を読み、最も適当なものをA～Eの中から1つ選びなさい。\n/,
  /^以下の問いに答えなさい。割り切れない場合は、問題文の指示にしたがい適切な数値を答えること。\n/,
];

const ORIGINALITY_NOTE = "ユーザー提供のオリジナル問題（一般知識ベースの創作文）。市販教材・書籍からの引用なし。";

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

function letterToIndex(letter: string): number {
  return letter.charCodeAt(0) - "A".charCodeAt(0);
}

function stripPreface(text: string): string {
  const trimmed = text.trim();
  for (const re of PREFACE_PATTERNS) {
    if (re.test(trimmed)) return trimmed.replace(re, "").trim();
  }
  return trimmed;
}

const CIRCLED_MARKER_RE = /^[①②③④⑤⑥⑦⑧⑨]/;

function buildExplanation(raw: string): string[] {
  let paragraphs = raw
    .trim()
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  if (paragraphs.length === 1 && paragraphs[0].includes("\n") && !CIRCLED_MARKER_RE.test(paragraphs[0])) {
    paragraphs = paragraphs[0]
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
  }

  paragraphs = paragraphs.map((p) => {
    const stripped = p.replace(CIRCLED_MARKER_RE, "");
    return stripped
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean)
      .join("");
  });

  if (paragraphs.length > 1 && paragraphs[paragraphs.length - 1].startsWith("よって")) {
    const last = paragraphs.pop() as string;
    paragraphs[paragraphs.length - 1] = paragraphs[paragraphs.length - 1] + last;
  }

  return paragraphs;
}

function parseFile(path: string, subCategory: string): Question[] {
  const raw = readFileSync(path, "utf-8");

  const parts = raw.split(/\n## 第(\d+)問\n/);
  const blocks: { num: string; text: string }[] = [];
  for (let i = 1; i < parts.length; i += 2) {
    const dashIdx = parts[i + 1].indexOf("\n\n---");
    const text = dashIdx === -1 ? parts[i + 1] : parts[i + 1].slice(0, dashIdx);
    blocks.push({ num: parts[i], text });
  }
  if (blocks.length !== 10) {
    throw new Error(`${path}: 10問のはずが${blocks.length}問しか見つかりませんでした`);
  }

  const blockRe =
    /([\s\S]+?)\n\n\*\*選択肢\*\*\nA：(.+?)　B：(.+?)　C：(.+?)　D：(.+?)　E：(.+?)\n\n<details>\n<summary>解答・解説を見る<\/summary>\n\n\*\*正解：([A-E])\*\*\n\n([\s\S]+?)\n\n<\/details>/;

  const questions: Question[] = [];
  for (const block of blocks) {
    const m = block.text.match(blockRe);
    if (!m) throw new Error(`第${block.num}問: パターンに一致しませんでした`);
    const [, questionRaw, a, b, c, d, e, letter, explanationRaw] = m;
    const questionText = stripPreface(questionRaw);
    const correctIdx = letterToIndex(letter);
    const options = [a, b, c, d, e];

    const tagged = options.map((text, idx) => ({ text, isCorrect: idx === correctIdx }));
    const uniqueTexts = new Set(tagged.map((t) => t.text));
    if (uniqueTexts.size !== tagged.length) {
      throw new Error(`第${block.num}問: 選択肢に重複があります`);
    }
    const shuffled = shuffle(tagged);
    const newCorrectIdx = shuffled.findIndex((o) => o.isCorrect);

    questions.push({
      category: "non_verbal",
      subCategory,
      title: null,
      questionText,
      options: shuffled.map((o) => o.text),
      correctAnswer: newCorrectIdx,
      explanation: buildExplanation(explanationRaw),
      difficulty: 3,
      status: "published",
      originalityNote: ORIGINALITY_NOTE,
    });
  }
  return questions;
}

function main() {
  const all: Question[] = [];
  for (const src of SOURCES) {
    const qs = parseFile(src.path, src.subCategory);
    console.log(`${src.subCategory}: ${qs.length}問`);
    all.push(...qs);
  }
  console.log(`合計: ${all.length}問`);

  writeFileSync(
    new URL("./seed_spi_nonverbal_batch5.json", import.meta.url),
    JSON.stringify({ questions: all }, null, 2)
  );
  console.log("Wrote scripts/seed_spi_nonverbal_batch5.json");
}

main();
