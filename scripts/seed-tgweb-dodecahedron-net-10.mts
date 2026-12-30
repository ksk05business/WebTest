// TG-WEB従来型「図形問題」に、正十二面体の展開図（となり合う面／向かい合う面）10題を追加する
// パーサースクリプト。ソースはユーザー提供のHTML（各問題に「問題用SVG」「解説用SVG」の2つの
// 展開図が埋め込まれている）。
// → category: tgweb_traditional_math, sub_category: 図形問題
//
// 各問題の最初のSVG（問題用・正解面のみ色付け）はそのままimage_data_uriとしてSVGのdata URIに
// 変換して保存する。2つ目のSVG（解説用・正解面との関係を線で示した図）は、DB側に「解説用の
// 2枚目の画像」を保存・表示する仕組みが無いため使わず、代わりに解説文（テキスト）だけで
// 完結するよう「下の図のように」等の解説図参照フレーズを削除・言い換えている。
//
// 選択肢は元ファイルの正解位置に偏りがあった（D・Eが1度も正解にならない）ため、
// 投入前にシャッフルしてcorrectAnswerを再計算する。
//
// 実行: node scripts/seed-tgweb-dodecahedron-net-10.mts
// → scripts/seed_tgweb_dodecahedron_net_10.json を生成（コミットしない）。

import { readFileSync, writeFileSync } from "node:fs";

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const SRC = "C:\\Users\\Keisuke Fukui\\Downloads\\tgweb_juunimentai3.html";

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

function cleanExplanation(s: string): string {
  return s
    .replace(/下の図のとおり、?/g, "実際に確認すると、")
    .replace(/下の図のように、?/g, "実際に確認すると、")
    .replace(/下の図では、?/g, "")
    // Q4のみ: 解説図の配置そのものを説明する文（画像を掲載しないため無意味になる）を丸ごと削除する。
    .replace(/面12を中心に真の隣接5面（7〜11）を実際に辺で囲むように配置し、面3ははなれた位置にあることを示している。\s*/g, "")
    .replace(/。<u>/g, "。")
    .replace(/<u>/g, "「")
    .replace(/<\/u>/g, "」")
    .replace(/<b>/g, "")
    .replace(/<\/b>/g, "")
    .trim();
}

function main() {
  const raw = readFileSync(SRC, "utf-8");

  // 問題ごとのHTMLコメント（<!-- ============ QN ============ -->）で分割する。
  // </div>を目印に境界を取ろうとすると、パート1→パート2の間に挟まる<h2 class="part">が
  // 境界判定を乱してQ6が丸ごと前の問題に飲み込まれる不具合が実際に発生したため、
  // この方式（コメント区切り）に変更した。
  const parts = raw.split(/<!-- ============ Q\d+ ============ -->/);
  const results: Question[] = [];

  for (const block of parts.slice(1)) {
    const qtitleMatch = block.match(/<div class="qtitle">【問題(\d+)】<\/div>/);
    const qnum = qtitleMatch ? qtitleMatch[1] : "?";

    const qtextMatch = block.match(/<div class="qtext">([\s\S]+?)<\/div>/);
    const questionText = stripTags(qtextMatch![1]);

    // 最初のSVGだけを問題用画像として使う（2つ目はdetails内の解説用SVGなので除外）。
    // インラインHTML内のSVGにはxmlns属性が無いことが多いが、<img>のdata URIとして単独で
    // 読み込む場合はxmlnsが無いとブラウザがSVGとして認識できず、画像が壊れて表示される
    // （実際にこの状態で発生し、image_data_uriを保存し直して修正した）。
    let questionSvg = block.match(/<svg[\s\S]+?<\/svg>/)![0];
    if (!questionSvg.includes("xmlns=")) {
      questionSvg = questionSvg.replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" ');
    }

    const choicesMatch = block.match(/<div class="choices">(.+?)<\/div>/);
    const choicesRaw = choicesMatch![1]; // 例: "A：5　B：9　C：12　D：4　E：6"
    const choiceItems = choicesRaw.split("　").map((c) => {
      const [label, text] = c.split("：");
      return { label: label.trim(), text: text.trim() };
    });

    const ansMatch = block.match(/<div class="ans">\s*([\s\S]+?)<\/div>/);
    const ansRawFull = ansMatch![1];
    const correctLetterMatch = ansRawFull.match(/正解：([A-E])/);
    const correctLetter = correctLetterMatch![1];

    // 「正解：C（12）<br>」の先頭行を取り除き、残りを解説本文として使う。
    const explanationBody = ansRawFull.replace(/^正解：[A-E]（\d+）\s*<br>\s*/, "");
    const explanationSegments = explanationBody
      .split(/<br>/)
      .map((s) => cleanExplanation(s))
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
      title: "正十二面体の展開図",
      questionText,
      options: shuffled,
      correctAnswer: newCorrectIndex,
      explanation: explanationSegments,
      imageDataUri,
      difficulty: 4,
      status: "published",
      originalityNote: "ユーザー提供のオリジナル問題（正十二面体の展開図、隣接面・向かい合う面の判定）。市販教材・書籍からの引用なし。",
    });
    console.log(`Parsed 問題${qnum}: 正解=${correctLetter}(${correctText}) → shuffled index ${newCorrectIndex}`);
  }

  console.log(`Total: ${results.length} questions.`);
  writeFileSync(
    "scripts/seed_tgweb_dodecahedron_net_10.json",
    JSON.stringify({ questions: results }, null, 2),
    "utf-8"
  );
  console.log("Wrote scripts/seed_tgweb_dodecahedron_net_10.json");
}

main();
