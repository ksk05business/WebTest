// TG-WEB新型「計数」図表の読み取りに追加20問（第3弾）を投入するパーサースクリプト。
// ソース: C:\Users\Keisuke Fukui\Downloads\tgweb_zuhyou3.html
// → category: tgweb_new_math, sub_category: 図表の読み取り
//
// 既存データと同じ形式（1問1表、選択肢は番号付き（1〜5択）、tables_jsonにHTML表をパースして格納）。
// titleは既存データの慣例に合わせ、ソースのh3見出し（▼構成比の計算 等）をそのまま使う
// （既存60問と同一タイトル文字列が複数使われている慣例と同様）。
// 選択肢をシャッフルし、解説文末尾の「正解は<b>N...</b>となります。」のNを新しい番号に置換する
// （括弧内のエンティティ名（丙 等）は選択肢の値そのものに含まれているため書き換え不要）。
//
// 実行: node scripts/seed-tgweb-zuhyou3.mts
// → scripts/seed_tgweb_zuhyou3.json を生成（コミットしない）。

import { readFileSync, writeFileSync } from "node:fs";

const SRC = "C:\\Users\\Keisuke Fukui\\Downloads\\tgweb_zuhyou3.html";

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

type TableBlock = { headers: string[]; rows: string[][] };

function parseTable(tableHtml: string): TableBlock {
  const trs = [...tableHtml.matchAll(/<tr>(.*?)<\/tr>/g)].map((m) => m[1]);
  const headers = [...trs[0].matchAll(/<th>(.*?)<\/th>/g)].map((m) => m[1].trim());
  const rows = trs.slice(1).map((r) => [...r.matchAll(/<td>(.*?)<\/td>/g)].map((m) => m[1].trim()));
  return { headers, rows };
}

function stripTags(s: string): string {
  return s.replace(/<[^>]+>/g, "");
}

type Question = {
  category: string;
  subCategory: string;
  title: string;
  questionText: string;
  tables: TableBlock[];
  options: string[];
  correctAnswer: number;
  explanation: string[];
  difficulty: number;
  status: string;
  originalityNote: string;
};

function main() {
  const raw = readFileSync(SRC, "utf-8");

  const tokenRe =
    /<h3 class="sub">▼(.+?)<\/h3>|<div class="q">\n<div class="qtitle">.*?<\/div>\n<div class="qtext">(.+?)<\/div>\n(<table>[\s\S]+?<\/table>)\n<div class="choices">((?:<div>.+?<\/div>)+)<\/div>\n<details><summary>解答＆解説<\/summary>\n<div class="ans">\n([\s\S]+?)\n<\/div>\n<\/details>\n<\/div>/g;

  let currentTitle = "";
  const questions: Question[] = [];
  const dist: Record<number, number> = {};
  let qCount = 0;

  for (const m of raw.matchAll(tokenRe)) {
    if (m[1] !== undefined) {
      currentTitle = m[1].trim();
      continue;
    }
    qCount++;
    const [, , qtext, tableHtml, choicesHtml, ansHtml] = m;
    if (!currentTitle) throw new Error(`問題${qCount}: no current title (h3.sub) found before this question`);

    const table = parseTable(tableHtml);

    const options: string[] = [];
    for (const cm of choicesHtml.matchAll(/<div>(\d+)\.\s*(.+?)<\/div>/g)) {
      options.push(cm[2].trim());
    }
    if (options.length < 2 || options.length > 5) {
      throw new Error(`問題${qCount}: unexpected option count ${options.length}`);
    }

    const correctMatch = ansHtml.match(/正解は<b>(\d+)/);
    if (!correctMatch) throw new Error(`問題${qCount}: could not find 正解は<b>N pattern`);
    const correctOldIdx = Number(correctMatch[1]) - 1;
    if (correctOldIdx < 0 || correctOldIdx >= options.length) {
      throw new Error(`問題${qCount}: correct index ${correctOldIdx} out of range`);
    }
    const correctText = options[correctOldIdx];

    const tagged = options.map((text, idx) => ({ text, isCorrect: idx === correctOldIdx }));
    const uniqueTexts = new Set(tagged.map((t) => t.text));
    if (uniqueTexts.size !== tagged.length) throw new Error(`問題${qCount}: duplicate option text`);
    const shuffled = shuffle(tagged);
    const newCorrectIdx = shuffled.findIndex((o) => o.isCorrect);
    dist[newCorrectIdx] = (dist[newCorrectIdx] ?? 0) + 1;

    const newAnsHtmlRaw = ansHtml.replace(
      /(正解は<b>)(\d+)((?:（[^）]+）)?・・・（答）<\/b>となります。)/,
      (_all, prefix, _oldNum, suffix) => `${prefix}${newCorrectIdx + 1}${suffix}`
    );
    if (newAnsHtmlRaw === ansHtml && correctOldIdx !== newCorrectIdx) {
      // 置換対象の末尾パターンが見つからなかった場合は明示的にエラーにする
      throw new Error(`問題${qCount}: could not rewrite 正解は<b>N...</b>となります。 pattern`);
    }

    const explanation = newAnsHtmlRaw
      .split("<br>")
      .map((line) => stripTags(line).trim())
      .filter(Boolean);

    questions.push({
      category: "tgweb_new_math",
      subCategory: "図表の読み取り",
      title: currentTitle,
      questionText: stripTags(qtext).trim(),
      tables: [table],
      options: shuffled.map((o) => o.text),
      correctAnswer: newCorrectIdx,
      explanation,
      difficulty: 3,
      status: "published",
      originalityNote: "オリジナルで新規生成した架空データによる問題（実在する統計・書籍等からの転載なし）。",
    });
  }

  console.log(`Built ${questions.length} questions.`);
  console.log("correct_answer distribution:", dist);

  writeFileSync(new URL("./seed_tgweb_zuhyou3.json", import.meta.url), JSON.stringify({ questions }, null, 2));
  console.log("Wrote scripts/seed_tgweb_zuhyou3.json");
}

main();
