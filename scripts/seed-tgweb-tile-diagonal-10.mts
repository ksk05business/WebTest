// TG-WEB従来型「図形問題」に、タイルと対角線の問題（縦H枚×横W枚のタイルに対角線を1本引いたとき、
// 対角線が通らないタイル数を求める）10題を追加するパーサースクリプト。
// → category: tgweb_traditional_math, sub_category: 図形問題
//
// 公式: 全体(H×W) - (H+W-GCD(H,W)) = 対角線が通らないタイル数。事前に全10問をこの式で
// 検算し、選択肢の正解と一致することを確認済み。
//
// 問題用の最初のSVG（グリッド＋赤い対角線のみ、色分けなし）はimage_data_uriとして保存する。
// 解説用の2枚目のSVG（対角線が通るマスをピンクで塗った図）は、DB側に解説用の2枚目の画像を
// 保存・表示する仕組みが無いため使わない（この問題は解説文＝①〜④の数式だけで完結しており、
// 「下の図」のような図参照フレーズも解説文中には含まれていないため、言い換え処理は不要）。
//
// 選択肢は元ファイルの正解位置に偏りがあった（D・Eが1度も正解にならない）ため、
// 投入前にシャッフルしてcorrectAnswerを再計算する。
//
// 実行: node scripts/seed-tgweb-tile-diagonal-10.mts
// → scripts/seed_tgweb_tile_diagonal_10.json を生成（コミットしない）。

import { readFileSync, writeFileSync } from "node:fs";

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const SRC = "C:\\Users\\Keisuke Fukui\\Downloads\\tgweb_tile.html";

type Question = {
  category: string;
  subCategory: string;
  title: string;
  questionText: string;
  options: string[];
  correctAnswer: number;
  explanation: string[];
  imageDataUri: string;
  difficulty: number;
  status: string;
  originalityNote: string;
};

function stripTags(s: string): string {
  return s.replace(/<[^>]+>/g, "").trim();
}

function main() {
  const raw = readFileSync(SRC, "utf-8");
  const parts = raw.split('<div class="q">');
  const results: Question[] = [];

  for (const block of parts.slice(1)) {
    const qtitleMatch = block.match(/<div class="qtitle">【問題(\d+)】<\/div>/);
    const qnum = qtitleMatch ? qtitleMatch[1] : "?";

    const qtextMatch = block.match(/<div class="qtext">([\s\S]+?)<\/div>/);
    const questionText = stripTags(qtextMatch![1]);

    // 最初のSVG（問題用・グリッドと赤い対角線のみ）だけを使う。2つ目は解説用の色分け図なので除外。
    let questionSvg = block.match(/<svg[\s\S]+?<\/svg>/)![0];
    if (!questionSvg.includes("xmlns=")) {
      questionSvg = questionSvg.replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" ');
    }

    const choicesMatch = block.match(/<div class="choices">(.+?)<\/div>/);
    const choicesRaw = choicesMatch![1];
    const choiceItems = choicesRaw.split("　").map((c) => {
      const [label, text] = c.split("：");
      return { label: label.trim(), text: text.trim() };
    });

    const ansMatch = block.match(/<div class="ans">\s*([\s\S]+?)<\/div>/);
    const ansRawFull = ansMatch![1];
    const correctLetterMatch = ansRawFull.match(/正解：([A-E])/);
    const correctLetter = correctLetterMatch![1];

    // 「正解：A（80個）<br>」の先頭行を取り除き、①〜④のステップを解説本文として使う。
    const explanationBody = ansRawFull.replace(/^正解：[A-E]（\d+個）\s*<br>\s*/, "");
    const explanationSegments = explanationBody
      .split(/<br>/)
      .map((s) => stripTags(s))
      .filter((s) => s.length > 0);

    const originalOptions = choiceItems.map((c) => c.text);
    const correctIndex = choiceItems.findIndex((c) => c.label === correctLetter);
    const correctText = originalOptions[correctIndex];

    const shuffled = shuffle(originalOptions);
    const newCorrectIndex = shuffled.indexOf(correctText);

    const svgBase64 = Buffer.from(questionSvg, "utf-8").toString("base64");
    const imageDataUri = `data:image/svg+xml;base64,${svgBase64}`;

    results.push({
      category: "tgweb_traditional_math",
      subCategory: "図形問題",
      title: "タイルと対角線の問題",
      questionText,
      options: shuffled.map((o) => `${o}個`),
      correctAnswer: newCorrectIndex,
      explanation: explanationSegments,
      imageDataUri,
      difficulty: 3,
      status: "published",
      originalityNote: "ユーザー提供のオリジナル問題（タイルと対角線、通過しないマス数の判定）。市販教材・書籍からの引用なし。",
    });
    console.log(`Parsed 問題${qnum}: 正解=${correctLetter}(${correctText}) → shuffled index ${newCorrectIndex}`);
  }

  console.log(`Total: ${results.length} questions.`);
  writeFileSync(
    "scripts/seed_tgweb_tile_diagonal_10.json",
    JSON.stringify({ questions: results }, null, 2),
    "utf-8"
  );
  console.log("Wrote scripts/seed_tgweb_tile_diagonal_10.json");
}

main();
