// SPI非言語「資料の読み取り」に、SPI非言語_資料の読み取りオリジナル20問(第2弾).md
// （ユーザー提供、Downloads配下、10パターン×2問＝20問）を投入するパーサー。
// → category: non_verbal, sub_category: 資料の読み取り
//
// 既存の「資料の読み取り」問題（本番D1、9問）はすべてis_mock_only=1（本番模試専用プール）
// のため、この第2弾も同じ運用に合わせis_mock_only=1で投入する（POST /api/admin/questionsは
// is_mock_onlyを受け付けないため、INSERT後にUPDATEで別途1に更新する必要がある）。
//
// ソースは「### 問題N」ごとに、（表がある場合は）導入文＋Markdown表＋設問文、
// 「**選択肢**」（A：〜　B：〜...の1行）、「**正解：X**」、「**解説**」という共通構成。
// 表が無い問題（パターン⑦連続値上げ・パターン⑨連立方程式）もある。
//
// 管理者用問題追加API（POST /api/admin/questions）に送るJSONペイロードを生成するだけに留める。
// 実行: node scripts/seed-spi-nonverbal-table-reading-batch2.mts
// → scripts/seed_spi_nonverbal_table_reading_batch2.json を生成（コミットしない）。

import { readFileSync, writeFileSync } from "node:fs";

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const SRC = "C:\\Users\\Keisuke Fukui\\Downloads\\SPI非言語_資料の読み取りオリジナル20問(第2弾).md";
const ORIGINALITY_NOTE = "ユーザー提供のオリジナル問題（一般知識ベースの創作文）。市販教材・書籍からの引用なし。";

type TableBlock = { headers: string[]; rows: (string | number)[][] };

type Question = {
  category: string;
  subCategory: string;
  title: null;
  questionText: string;
  tables: TableBlock[] | null;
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

function parseCell(raw: string): string | number {
  const trimmed = raw.trim();
  return /^-?\d+(\.\d+)?$/.test(trimmed) ? Number(trimmed) : trimmed;
}

function parseMarkdownTableRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((c) => c.trim());
}

// questionArea（導入文＋任意で表＋設問文）から表を検出して分離する。
// 表が無い場合はtable=nullを返し、questionTextはそのまま全文を使う。
function extractTable(questionArea: string): { questionText: string; table: TableBlock | null } {
  const lines = questionArea.split("\n");
  let tableStart = -1;
  let tableEnd = -1;
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].trim().startsWith("|")) {
      if (tableStart === -1) tableStart = i;
      tableEnd = i;
    } else if (tableStart !== -1) {
      break;
    }
  }

  if (tableStart === -1) {
    return { questionText: questionArea.trim(), table: null };
  }

  const introText = lines.slice(0, tableStart).join("\n").trim();
  const afterText = lines.slice(tableEnd + 1).join("\n").trim();
  const tableLines = lines.slice(tableStart, tableEnd + 1).filter((l) => l.trim().length > 0);

  const headers = parseMarkdownTableRow(tableLines[0]);
  // 2行目（|---|---|...|）は区切り行なので除外し、3行目以降をデータ行として扱う。
  const dataRows = tableLines.slice(2).map((line) => parseMarkdownTableRow(line).map(parseCell));

  const questionText = introText && afterText ? `${introText}\n\n${afterText}` : introText || afterText;
  return { questionText, table: { headers, rows: dataRows } };
}

// 解説を既存DBの粒度（1ステップ=1配列要素）に近づける。空行が無く複数行の場合は行単位で分割する。
function buildExplanation(raw: string): string[] {
  const paragraphs = raw
    .trim()
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  if (paragraphs.length === 1 && paragraphs[0].includes("\n")) {
    return paragraphs[0]
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
  }
  return paragraphs;
}

function main() {
  const raw = readFileSync(SRC, "utf-8");

  const parts = raw.split(/### 問題(\d+)\n/);
  const blocks: { num: string; text: string }[] = [];
  for (let i = 1; i < parts.length; i += 2) {
    let text = parts[i + 1];
    const dashIdx = text.indexOf("\n---");
    if (dashIdx !== -1) text = text.slice(0, dashIdx);
    blocks.push({ num: parts[i], text });
  }
  if (blocks.length !== 20) {
    throw new Error(`20問のはずが${blocks.length}問しか見つかりませんでした`);
  }

  const blockRe =
    /([\s\S]+?)\n\n\*\*選択肢\*\*\nA：(.+?)　B：(.+?)　C：(.+?)　D：(.+?)　E：(.+?)\n\n\*\*正解：([A-E])\*\*\n\n\*\*解説\*\*\n([\s\S]+)/;

  const questions: Question[] = [];
  for (const block of blocks) {
    const m = block.text.match(blockRe);
    if (!m) throw new Error(`問題${block.num}: パターンに一致しませんでした`);
    const [, questionArea, a, b, c, d, e, letter, explanationRaw] = m;

    const { questionText, table } = extractTable(questionArea);
    const correctIdx = letterToIndex(letter);
    const options = [a, b, c, d, e];

    const tagged = options.map((text, idx) => ({ text, isCorrect: idx === correctIdx }));
    const uniqueTexts = new Set(tagged.map((t) => t.text));
    if (uniqueTexts.size !== tagged.length) {
      throw new Error(`問題${block.num}: 選択肢に重複があります`);
    }
    const shuffled = shuffle(tagged);
    const newCorrectIdx = shuffled.findIndex((o) => o.isCorrect);

    questions.push({
      category: "non_verbal",
      subCategory: "資料の読み取り",
      title: null,
      questionText,
      tables: table ? [table] : null,
      options: shuffled.map((o) => o.text),
      correctAnswer: newCorrectIdx,
      explanation: buildExplanation(explanationRaw),
      difficulty: 3,
      status: "published",
      originalityNote: ORIGINALITY_NOTE,
    });
  }

  console.log(`合計: ${questions.length}問（表あり: ${questions.filter((q) => q.tables).length}問, 表なし: ${questions.filter((q) => !q.tables).length}問）`);

  writeFileSync(
    new URL("./seed_spi_nonverbal_table_reading_batch2.json", import.meta.url),
    JSON.stringify({ questions }, null, 2)
  );
  console.log("Wrote scripts/seed_spi_nonverbal_table_reading_batch2.json");
}

main();
