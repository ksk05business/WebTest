// GAB「計数理解/資料の読み取り」向け、ユーザー提供の表読み取り問題（追加30題）を取り込むスクリプト。
// 元データ: C:\Users\Keisuke Fukui\Downloads\GAB_table_questions_set3_30.md
// 元データは正解が選択肢Cに大きく偏っていたため、出題時の偏りを避けるためスクリプト側で選択肢をシャッフルする。
// 「共通の図表」で2問がペアになっているものは、既存の投入例（passage_group_id）にならい、
// 同じ図表を参照する設問同士を連続出題できるよう共通のpassage_group_idを付与する。
//
// 実行: node scripts/seed-gab-quantitative-table-set3.mts
// → scripts/seed_gab_quantitative_table_set3.json を生成（このjsonファイル自体はコミットしない）。

import { readFileSync, writeFileSync } from "node:fs";

const SRC_PATH = "C:\\Users\\Keisuke Fukui\\Downloads\\GAB_table_questions_set3_30.md";
const CATEGORY = "gab_quantitative";
const SUB_CATEGORY = "資料の読み取り";
const ORIGINALITY_NOTE = "ユーザー提供のオリジナル問題（GAB: 計数理解/資料の読み取り）";
// 既存データの最大passage_group_id（本番D1で確認済み: 9450）より確実に大きい値から採番する。
const GROUP_ID_START = 9451;

type TableBlock = { headers: string[]; rows: (string | number)[][] };

type ParsedQuestion = {
  number: string; // "問1" や "問11" など（ログ確認用、DBには保存しない）
  title: string;
  table: TableBlock;
  questionText: string;
  choices: { letter: string; text: string }[];
  correctLetter: string;
  explanation: string;
  groupKey?: string; // 共通の図表を持つ問題同士で同じ値を持つ（heading原文をそのまま使う）
};

function parseTable(tableText: string): TableBlock {
  const lines = tableText
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.startsWith("|"));
  const rows = lines
    .filter((l) => !/^\|[\s|:-]+\|$/.test(l)) // 区切り行（|---|---|）を除外
    .map((l) =>
      l
        .split("|")
        .slice(1, -1)
        .map((cell) => cell.trim())
    );
  const [headers, ...dataRows] = rows;
  return { headers, rows: dataRows };
}

function parseSubQuestion(
  segment: string,
  title: string,
  table: TableBlock,
  numberLabel: string,
  groupKey?: string
): ParsedQuestion {
  const qMatch = segment.match(/\*\*問\d+\*\*[:：]\s*([^\n]+)/) ?? segment.match(/\*\*問題\*\*[:：]\s*([^\n]+)/);
  if (!qMatch) throw new Error(`question text not found for ${numberLabel}`);
  const questionText = qMatch[1].trim();

  const choiceMatches = [...segment.matchAll(/^-\s*([A-E])[:：]\s*(.+)$/gm)];
  if (choiceMatches.length !== 5) {
    throw new Error(`expected 5 choices for ${numberLabel}, got ${choiceMatches.length}`);
  }
  const choices = choiceMatches.map((m) => ({ letter: m[1], text: m[2].trim() }));

  const correctMatch = segment.match(/\*\*正解[:：]\s*([A-E])\*\*/);
  if (!correctMatch) throw new Error(`correct answer not found for ${numberLabel}`);
  const correctLetter = correctMatch[1];

  const afterCorrect = segment.slice(segment.indexOf(correctMatch[0]) + correctMatch[0].length);
  const explanation = afterCorrect.split(/\n-{3,}\s*$/m)[0].trim();
  if (!explanation) throw new Error(`explanation not found for ${numberLabel}`);

  return { number: numberLabel, title, table, questionText, choices, correctLetter, explanation, groupKey };
}

function parseBlocks(raw: string): ParsedQuestion[] {
  const headingRe = /^### (問[^\n]*)$/gm;
  const matches = [...raw.matchAll(headingRe)];
  const results: ParsedQuestion[] = [];

  for (let i = 0; i < matches.length; i++) {
    const heading = matches[i][1].trim();
    const start = matches[i].index!;
    const end = i + 1 < matches.length ? matches[i + 1].index! : raw.length;
    const body = raw.slice(start, end);

    const titleMatch = body.match(/^\*\*([^*\n]+)\*\*\s*$/m);
    if (!titleMatch) throw new Error(`title not found for heading "${heading}"`);
    const title = titleMatch[1].trim();

    const tableStart = body.indexOf("\n", body.indexOf(titleMatch[0])) + 1;
    const tableTextMatch = body.slice(tableStart).match(/^((?:\|.*\n?)+)/m);
    if (!tableTextMatch) throw new Error(`table not found for heading "${heading}"`);
    const table = parseTable(tableTextMatch[1]);

    const isPair = heading.includes("・");
    if (!isPair) {
      results.push(parseSubQuestion(body, title, table, heading));
    } else {
      // 「問11・問12（共通の図表）」のように、1つの図表を2問で共有するケース。
      const subHeadingRe = /\*\*問(\d+)\*\*[:：]/g;
      const subMatches = [...body.matchAll(subHeadingRe)];
      if (subMatches.length < 2) throw new Error(`expected 2 sub-questions for heading "${heading}"`);
      for (let j = 0; j < subMatches.length; j++) {
        const subStart = subMatches[j].index!;
        const subEnd = j + 1 < subMatches.length ? subMatches[j + 1].index! : body.length;
        const segment = body.slice(subStart, subEnd);
        results.push(parseSubQuestion(segment, title, table, `問${subMatches[j][1]}`, heading));
      }
    }
  }
  return results;
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function main() {
  const raw = readFileSync(SRC_PATH, "utf8");
  const questions = parseBlocks(raw);
  console.log(`Parsed ${questions.length} questions.`);
  if (questions.length !== 30) {
    throw new Error(`Expected 30 questions, got ${questions.length}`);
  }

  const groupIdByKey = new Map<string, number>();
  let nextGroupId = GROUP_ID_START;
  const LETTERS = ["A", "B", "C", "D", "E"];

  const payload = questions.map((q) => {
    const indexed = q.choices.map((c) => ({ text: c.text, isCorrect: c.letter === q.correctLetter }));
    const shuffled = shuffle(indexed);
    const correctAnswer = shuffled.findIndex((c) => c.isCorrect);
    if (correctAnswer === -1) throw new Error(`could not resolve correct answer for ${q.number}`);

    // 元データの解説文は末尾に「よって選択肢Xが正解。」と原文の選択肢位置を明記しているため、
    // シャッフル後の新しい位置の文字に置き換えないと解説と実際の正解表示が食い違ってしまう。
    const newLetter = LETTERS[correctAnswer];
    const letterRefPattern = new RegExp(`選択肢${q.correctLetter}が正解`, "g");
    if (!letterRefPattern.test(q.explanation)) {
      throw new Error(`explanation for ${q.number} does not reference 選択肢${q.correctLetter}が正解`);
    }
    const explanation = q.explanation.replace(letterRefPattern, `選択肢${newLetter}が正解`);

    let passageGroupId: number | null = null;
    if (q.groupKey) {
      if (!groupIdByKey.has(q.groupKey)) {
        groupIdByKey.set(q.groupKey, nextGroupId);
        nextGroupId += 1;
      }
      passageGroupId = groupIdByKey.get(q.groupKey)!;
    }

    return {
      category: CATEGORY,
      subCategory: SUB_CATEGORY,
      title: q.title,
      questionText: q.questionText,
      tables: [q.table],
      options: shuffled.map((c) => c.text),
      correctAnswer,
      explanation: [explanation],
      difficulty: 4,
      status: "published",
      originalityNote: ORIGINALITY_NOTE,
      passageGroupId,
    };
  });

  writeFileSync(
    new URL("./seed_gab_quantitative_table_set3.json", import.meta.url),
    JSON.stringify({ questions: payload })
  );
  console.log(`Generated payload for ${payload.length} questions.`);
  console.log(`Groups used: ${[...groupIdByKey.entries()].map(([k, v]) => `${v}:${k}`).join(", ")}`);
}

main();
