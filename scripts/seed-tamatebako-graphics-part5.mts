// 玉手箱「計数」図表の読み取り Part5（折れ線・棒・円グラフ、追加30問）を投入するパーサースクリプト。
// ソース: C:\Users\Keisuke Fukui\Downloads\tamatebako_zuhyou_yomitori_part5.html
//
// 画像を含む問題は1問あたりのSQL文がD1の上限を超えるため、生SQLではなくPOST /api/admin/questions
// （bind()によるパラメータ化クエリ）経由で投入する。このスクリプトはHTMLを直接パースして
// そのAPIに送るJSONペイロードを生成する（scripts/seed-tamatebako-graphics-part2.mtsのように
// base64画像データを手動でスクリプトへ転記するのではなく、元のHTMLファイルからプログラムで抽出する）。
//
// LG（折れ線グラフ）区間は設問文自体に対象（都市名・店名等）が含まれないため、画像を目視確認して
// タイトルの対象名を特定した（湊市/旭商店/瑞穂パーク/結ヶ丘工場/日高地域/翔南サイト/風見市/南風商店）。
// BG/PC/MC区間は設問文に対象名が明記されているため、そのまま抽出して使用。
//
// 実行: node scripts/seed-tamatebako-graphics-part5.mts
// → scripts/seed_tamatebako_graphics_part5.json を生成（コミットしない、画像データを含むため巨大）。

import { readFileSync, writeFileSync } from "node:fs";

const SRC = "C:\\Users\\Keisuke Fukui\\Downloads\\tamatebako_zuhyou_yomitori_part5.html";

const TITLES: Record<string, string> = {
  "LG-35": "湊市の気温（折れ線グラフ）",
  "LG-36": "旭商店の売上高と経費（折れ線グラフ）",
  "LG-37": "瑞穂パークの来場者数（折れ線グラフ）",
  "LG-38": "結ヶ丘工場の生産数と不良品数（折れ線グラフ）",
  "LG-39": "日高地域の降水量と蒸発量（折れ線グラフ）",
  "LG-40": "翔南サイトの閲覧数（折れ線グラフ）",
  "LG-41": "風見市の気温（折れ線グラフ）",
  "LG-42": "南風商店の売上高と経費（折れ線グラフ）",
  "BG-35": "ポーランドの医薬品産業売上高対前年比（棒グラフ）",
  "BG-36": "朝日社広報部門売上高対前年比（棒グラフ）",
  "BG-37": "泉チェーン池袋店来店客数対前年比（棒グラフ）",
  "BG-38": "蒼天市運輸業従業員数対前年比（棒グラフ）",
  "BG-39": "ブラジル化学産業売上高対前年比（棒グラフ）",
  "BG-40": "琥珀社営業部門売上高対前年比（棒グラフ）",
  "BG-41": "花水木チェーン渋谷店来店客数対前年比（棒グラフ）",
  "BG-42": "星野市IT業従業員数対前年比（棒グラフ）",
  "PC-33": "東雲家の月間食費内訳（円グラフ）",
  "PC-34": "緑風大学生協の書籍販売額内訳（円グラフ）",
  "PC-35": "杜の里社の通勤手段構成（円グラフ）",
  "PC-36": "水明フェスティバル来場者の年代別構成（円グラフ）",
  "PC-37": "西原社の月間販促費内訳（円グラフ）",
  "PC-38": "丘見市の予算内訳（円グラフ）",
  "PC-39": "陽光社の事業別売上構成（円グラフ）",
  "MC-33": "北斗大学の授業形態別受講比率（円グラフ・倍率計算）",
  "MC-34": "栄量販店の家電カテゴリ別販売台数構成（円グラフ・倍率計算）",
  "MC-35": "彩サービスの利用者年代構成（円グラフ・倍率計算）",
  "MC-36": "若竹国の輸出額内訳（円グラフ・倍率計算）",
  "MC-37": "千歳市の年代別人口構成（円グラフ・倍率計算）",
  "MC-38": "若葉大学の授業形態別受講比率（円グラフ・倍率計算）",
  "MC-39": "橙花量販店の家電カテゴリ別販売台数構成（円グラフ・倍率計算）",
};

const LETTERS5 = ["A", "B", "C", "D", "E"] as const;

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
  imageDataUri: string;
  options: string[];
  correctAnswer: number;
  explanation: string[];
  difficulty: number;
  status: string;
  originalityNote: string;
};

function main() {
  const raw = readFileSync(SRC, "utf-8");

  const probRe =
    /<h3>([A-Z]+-\d+)<\/h3><div class='problem'>\n問題：(.+?)\n<img src="(data:image\/png;base64,[^"]+)"[^>]*>\n<ul class="choices">((?:<li>○[A-E]：[^<]+<\/li>)+)<\/ul>\n<\/div>/g;

  const problems = new Map<
    string,
    { stem: string; imageDataUri: string; options: { letter: string; text: string }[] }
  >();

  for (const m of raw.matchAll(probRe)) {
    const [, code, stem, imageDataUri, liBlock] = m;
    const options: { letter: string; text: string }[] = [];
    for (const li of liBlock.matchAll(/<li>○([A-E])：([^<]+)<\/li>/g)) {
      options.push({ letter: li[1], text: li[2].trim() });
    }
    if (options.length !== 5) throw new Error(`${code}: expected 5 options, got ${options.length}`);
    problems.set(code, { stem: stem.trim(), imageDataUri, options });
  }
  console.log(`Found ${problems.size} problem blocks.`);

  const ansRe =
    /<div class="answer-block"><div class="answer-title">([A-Z]+-\d+)\s*正解：([A-E])（[^）]*）<\/div>(.+?)<\/div>/g;
  const answers = new Map<string, { letter: string; explanation: string }>();
  for (const m of raw.matchAll(ansRe)) {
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

    questions.push({
      category: "tamatebako_math",
      subCategory: "図表の読み取り",
      title,
      questionText: prob.stem,
      imageDataUri: prob.imageDataUri,
      options: shuffled.map((o) => o.text),
      correctAnswer: newCorrectIdx,
      explanation: [ans.explanation],
      difficulty: 3,
      status: "published",
      originalityNote: "オリジナルで新規生成した架空データによる問題（実在する統計・書籍等からの転載なし）。",
    });
  }

  console.log(`Built ${questions.length} questions.`);
  console.log("correct_answer distribution:", dist);

  writeFileSync(
    new URL("./seed_tamatebako_graphics_part5.json", import.meta.url),
    JSON.stringify({ questions }, null, 2)
  );
  console.log("Wrote scripts/seed_tamatebako_graphics_part5.json");
}

main();
