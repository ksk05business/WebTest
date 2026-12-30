// 玉手箱「表の空欄推測」に追加40問（A-13〜E-20、Part3）を投入するためのパーサースクリプト。
// ソース: C:\Users\Keisuke Fukui\Downloads\tamatebako_keisu_40_part3.md
// 既存60問（A-1〜E-12）の続き。DB確認済みで重複なし（新規追加）。
//
// 5パターン（比例／等差数列／割合／連立方程式／順位補間）×各8問=40問。表は選択肢とは無関係な
// 独立データ（tables_json）として保存し、選択肢5つ（A〜Eの値そのもの、記号無し）はテキスト内容で
// 正誤を追跡しシャッフルする。
//
// パターンEの解説文には「D（84／33）」のようにテーブル内の案件記号（A〜F、選択肢とは別の
// データ列ラベル）への言及があるが、これは選択肢の記号とは無関係な本文内容の参照であり、
// シャッフルの影響を受けないためそのまま無変更で使う（他パターンの解説はそもそも記号を
// 一切参照しない計算過程のみのため、いずれも解説の書き換えは不要）。
// パターンDの解説は<br>タグで複数ステップに区切られているため、explanation配列の複数要素に分割する。
//
// 実行: node scripts/seed-tamatebako-keisu-table-40.mts
// → scripts/seed_tamatebako_keisu_table_40.json を生成（コミットしない）。

import { readFileSync, writeFileSync } from "node:fs";

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const LETTERS5 = ["A", "B", "C", "D", "E"] as const;

type TableBlock = { headers: string[]; rows: string[][] };

function parseMarkdownTable(block: string): TableBlock {
  const lines = block.trim().split("\n").filter(Boolean);
  const cells = (line: string) => line.split("|").slice(1, -1).map((s) => s.trim());
  const headers = cells(lines[0]);
  const rows = lines.slice(2).map(cells);
  return { headers, rows };
}

const TITLES: Record<string, string> = {
  "A-13": "来店客数と販売数（比例）",
  "A-14": "走行距離と燃料消費量（比例）",
  "A-15": "印刷ページ数とインク使用量（比例）",
  "A-16": "労働時間と生産部品数（比例）",
  "A-17": "出席者数と配布資料数（比例）",
  "A-18": "発電量とCO2排出量（比例）",
  "A-19": "来場者数と売店の売上（比例）",
  "A-20": "動画再生回数と広告収益（比例）",
  "B-13": "貸し会議室の利用時間と料金（等差数列）",
  "B-14": "ワークショップの参加人数と会場費（等差数列）",
  "B-15": "宅配便の重量と配送料（等差数列）",
  "B-16": "コピー枚数と印刷代（等差数列）",
  "B-17": "勤続年数と退職金積立額（等差数列）",
  "B-18": "会員継続月数とポイント累計（等差数列）",
  "B-19": "研修受講回数と習熟度スコア（等差数列）",
  "B-20": "植樹本数と吸収CO2量（等差数列）",
  "C-13": "eスポーツ大会のチーム別登録者数（割合）",
  "C-14": "チェーン店の店舗別来店者数（割合）",
  "C-15": "オフィスビルの棟別入館者数（割合）",
  "C-16": "ペット保険の部門別契約件数（割合）",
  "C-17": "スクールのコース別受講者数（割合）",
  "C-18": "サポートセンターの対応手段別件数（割合）",
  "C-19": "映画館の時間帯別来場者数（割合）",
  "C-20": "通販サイトの顧客区分別注文件数（割合）",
  "D-13": "アイスクリーム店の週次売上（連立方程式）",
  "D-14": "スーパーの週次売上（連立方程式）",
  "D-15": "金物店の週次売上（連立方程式）",
  "D-16": "おもちゃ屋の週次売上（連立方程式）",
  "D-17": "パン屋の週次売上（連立方程式）",
  "D-18": "携帯ショップの週次売上（連立方程式）",
  "D-19": "花屋の週次売上（連立方程式）",
  "D-20": "文房具店の週次売上（連立方程式）",
  "E-13": "引っ越し料金の順位補間",
  "E-14": "印刷料金の順位補間",
  "E-15": "造園工事費用の順位補間",
  "E-16": "清掃料金の順位補間",
  "E-17": "撮影料金の順位補間",
  "E-18": "運送料金の順位補間",
  "E-19": "警備委託料金の順位補間",
  "E-20": "翻訳料金の順位補間",
};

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
  const SRC = "C:\\Users\\Keisuke Fukui\\Downloads\\tamatebako_keisu_40_part3.md";
  const raw = readFileSync(SRC, "utf-8");

  const [problemsArea, answersArea] = raw.split(/\n# 解答・解説\n/);
  if (!answersArea) throw new Error("could not split problems/answers sections");

  // ---- 問題本体 ----
  const probParts = problemsArea.split(/\n### ([A-E]-\d+)\n/);
  const probBlocks: { code: string; text: string }[] = [];
  for (let i = 1; i < probParts.length; i += 2) probBlocks.push({ code: probParts[i], text: probParts[i + 1] });
  console.log(`Found ${probBlocks.length} problem blocks.`);

  const probRe =
    /^(.+)\n\n((?:\|.*\n)+)\n選択肢\n((?:- ○[A-E]：.+\n?)+)/;

  const problems = new Map<
    string,
    { stem: string; table: TableBlock; options: { letter: string; text: string }[] }
  >();

  for (const block of probBlocks) {
    const m = (block.text + "\n\n").match(probRe);
    if (!m) throw new Error(`${block.code}: problem block did not match expected format`);
    const [, stem, tableText, optionsText] = m;
    const table = parseMarkdownTable(tableText);
    const optLines = optionsText.trim().split("\n");
    const options = optLines.map((line) => {
      const om = line.match(/^- ○([A-E])：(.+)$/);
      if (!om) throw new Error(`${block.code}: bad option line "${line}"`);
      return { letter: om[1], text: om[2].trim() };
    });
    if (options.length !== 5) throw new Error(`${block.code}: expected 5 options, got ${options.length}`);
    problems.set(block.code, { stem: stem.trim(), table, options });
  }

  // ---- 解答・解説 ----
  const ansRe =
    /\*\*([A-E]-\d+)　正解：([A-E])（[^）]*）\*\*\s*\n([\s\S]+?)(?=\n\n\*\*[A-E]-\d+　正解|\n\n## パターン|$)/g;
  const answers = new Map<string, { letter: string; explanation: string }>();
  for (const m of answersArea.matchAll(ansRe)) {
    const [, code, letter, explanation] = m;
    answers.set(code, { letter, explanation: explanation.trim() });
  }
  console.log(`Found ${answers.size} answer blocks.`);

  const questions: Question[] = [];
  const dist: Record<number, number> = {};

  for (const [code, prob] of problems) {
    const ans = answers.get(code);
    if (!ans) throw new Error(`${code}: no matching answer block found`);
    const title = TITLES[code];
    if (!title) throw new Error(`${code}: no title mapping defined`);

    const correctOldIdx = LETTERS5.indexOf(ans.letter as (typeof LETTERS5)[number]);
    if (prob.options[correctOldIdx].letter !== ans.letter) {
      throw new Error(`${code}: option order mismatch`);
    }
    const correctText = prob.options[correctOldIdx].text;

    const tagged = prob.options.map((o) => ({ text: o.text, isCorrect: o.text === correctText }));
    const uniqueTexts = new Set(tagged.map((t) => t.text));
    if (uniqueTexts.size !== tagged.length) throw new Error(`${code}: duplicate option text`);
    const shuffled = shuffle(tagged);
    const newCorrectIdx = shuffled.findIndex((o) => o.isCorrect);
    dist[newCorrectIdx] = (dist[newCorrectIdx] ?? 0) + 1;

    const explanationSteps = ans.explanation
      .split("<br>")
      .map((s) => s.trim())
      .filter(Boolean);

    questions.push({
      category: "tamatebako_math",
      subCategory: "表の空欄推測",
      title,
      questionText: prob.stem,
      tables: [prob.table],
      options: shuffled.map((o) => o.text),
      correctAnswer: newCorrectIdx,
      explanation: explanationSteps,
      difficulty: 3,
      status: "published",
      originalityNote: "オリジナルで新規生成した架空データによる問題（実在する統計・書籍等からの転載なし）。",
    });
  }

  console.log(`Built ${questions.length} questions.`);
  console.log("correct_answer distribution:", dist);

  writeFileSync(
    new URL("./seed_tamatebako_keisu_table_40.json", import.meta.url),
    JSON.stringify({ questions }, null, 2)
  );
  console.log("Wrote scripts/seed_tamatebako_keisu_table_40.json");
}

main();
