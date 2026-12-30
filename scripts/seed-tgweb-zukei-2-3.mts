// TG-WEB従来型「図形問題」に、tgweb_zukei2.html・tgweb_zukei3.htmlの合計40問を投入する
// パーサー＋SVG合成スクリプト。
//
// ソースはインラインSVG（複数の図を横並び・複数行に配置したもの、単独の図、図なしの純テキスト
// 問題が混在）で、既存DBのようなbase64 PNGではない。<img>はdata:image/svg+xml;base64,を
// そのままレンダリングできるため、複数の<svg>を1枚の合成SVGにまとめてimageDataUriとして保存する
// （<svg>のネスト機能で元のviewBox/widthをそのまま子要素として配置し、座標変換の手計算を避けている）。
//
// 特殊対応:
// - zukei3のパート2（展開図の点の対応、問題5〜8）は、セクション見出し直後に置かれた1枚の展開図を
//   4問共通で参照する構成のため、そのSVGを4問すべてに複製して埋め込む。
// - zukei3の問題14は「問題13と同じ条件」として自身の図を持たないため、問題13の合成画像を流用する。
//
// titleは各h2.partの見出し（パート名、末尾の「（N題）」は除く）をそのまま使う。
//
// 実行: node scripts/seed-tgweb-zukei-2-3.mts
// → scripts/seed_tgweb_zukei_2_3.json を生成（コミットしない、画像データを含むため大きめ）。

import { readFileSync, writeFileSync } from "node:fs";

const SRC_PATHS = [
  "C:\\Users\\Keisuke Fukui\\Downloads\\tgweb_zukei2.html",
  "C:\\Users\\Keisuke Fukui\\Downloads\\tgweb_zukei3.html",
];

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function stripTags(s: string): string {
  return s.replace(/<[^>]+>/g, "");
}

function escapeXmlText(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

// ---- SVG合成 ----

type PlacedFigure = { xml: string; width: number; height: number };

function parseSvgAttrs(attrsStr: string): { viewBox: string; width: number; height: number } {
  const vbMatch = attrsStr.match(/viewBox="([^"]+)"/);
  if (!vbMatch) throw new Error(`svg missing viewBox: ${attrsStr}`);
  const viewBox = vbMatch[1];
  const parts = viewBox.trim().split(/\s+/).map(Number);
  const vbW = parts[2];
  const vbH = parts[3];
  const widthMatch = attrsStr.match(/width="(\d+)"/);
  if (!widthMatch) throw new Error(`svg missing width: ${attrsStr}`);
  const width = Number(widthMatch[1]);
  const heightMatch = attrsStr.match(/height="(\d+)"/);
  const height = heightMatch ? Number(heightMatch[1]) : Math.round((width * vbH) / vbW);
  return { viewBox, width, height };
}

// 1個の<svg>要素を、合成キャンバス内の(x,y)位置に配置するノードを作る（ネストしたsvgとして
// 元のviewBox/内容をそのまま再利用する）。
function placeSvg(svgAttrs: string, inner: string, x: number, y: number): PlacedFigure {
  const { viewBox, width, height } = parseSvgAttrs(svgAttrs);
  return {
    xml: `<svg x="${x}" y="${y}" width="${width}" height="${height}" viewBox="${viewBox}">${inner}</svg>`,
    width,
    height,
  };
}

function placePlaceholder(x: number, y: number, width: number, height: number): PlacedFigure {
  return {
    xml: `<g transform="translate(${x},${y})"><rect width="${width}" height="${height}" fill="none" stroke="#999" stroke-dasharray="4,3"/><text x="${
      width / 2
    }" y="${height / 2 + 10}" font-size="28" text-anchor="middle">？</text></g>`,
    width,
    height,
  };
}

type FigureSpec = { kind: "svg"; attrs: string; inner: string; caption: string | null } | { kind: "placeholder"; caption: string | null };

// <div class="imgrow">...</div> の中身から<figure>を抽出する。
function parseFiguresInRow(rowInner: string): FigureSpec[] {
  const figs: FigureSpec[] = [];
  const figureRe = /<figure>(<svg([^>]*)>([\s\S]*?)<\/svg>|<div[^>]*>[\s\S]*?<\/div>)(?:<figcaption>([\s\S]*?)<\/figcaption>)?<\/figure>/g;
  for (const m of rowInner.matchAll(figureRe)) {
    const [, content, svgAttrs, svgInner, captionRaw] = m;
    const caption = captionRaw !== undefined ? stripTags(captionRaw).trim() : null;
    if (content.startsWith("<svg")) {
      figs.push({ kind: "svg", attrs: svgAttrs, inner: svgInner, caption });
    } else {
      figs.push({ kind: "placeholder", caption });
    }
  }
  return figs;
}

// 1行分のFigureSpec配列を、指定のyオフセットから配置してPlacedFigure化する。
// プレースホルダー（？）のサイズは、同じ行の直前の実図と同じサイズを使う（無ければ90×90既定）。
function layoutRow(figs: FigureSpec[], yOffset: number): { placed: PlacedFigure[]; captions: { text: string; cx: number; y: number }[]; width: number; height: number } {
  const gap = 20;
  let x = 0;
  let maxH = 0;
  const placed: PlacedFigure[] = [];
  const captions: { text: string; cx: number; y: number }[] = [];
  let lastSize = { width: 90, height: 90 };

  for (const fig of figs) {
    let pf: PlacedFigure;
    if (fig.kind === "svg") {
      pf = placeSvg(fig.attrs, fig.inner, x, yOffset);
      lastSize = { width: pf.width, height: pf.height };
    } else {
      pf = placePlaceholder(x, yOffset, lastSize.width, lastSize.height);
    }
    placed.push(pf);
    maxH = Math.max(maxH, pf.height);
    if (fig.caption) {
      captions.push({ text: fig.caption, cx: x + pf.width / 2, y: 0 /* filled below */ });
    }
    x += pf.width + gap;
  }
  const rowWidth = Math.max(0, x - gap);
  const hasCaption = captions.length > 0;
  const captionY = yOffset + maxH + 16;
  captions.forEach((c) => (c.y = captionY));
  const rowHeight = maxH + (hasCaption ? 22 : 0);
  return { placed, captions, width: rowWidth, height: rowHeight };
}

// 複数行（imgrow）ぶんのFigureSpec[][]を1枚の合成SVGにまとめ、data URIとして返す。
function composeImage(rows: FigureSpec[][]): string {
  const rowGap = 24;
  let yCursor = 0;
  let canvasWidth = 0;
  const allXml: string[] = [];

  for (const row of rows) {
    const { placed, captions, width, height } = layoutRow(row, yCursor);
    placed.forEach((p) => allXml.push(p.xml));
    captions.forEach((c) => {
      allXml.push(
        `<text x="${c.cx}" y="${c.y}" font-size="13" text-anchor="middle" fill="#333">${escapeXmlText(c.text)}</text>`
      );
    });
    canvasWidth = Math.max(canvasWidth, width);
    yCursor += height + rowGap;
  }
  const canvasHeight = Math.max(0, yCursor - rowGap);

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${canvasWidth} ${canvasHeight}" width="${canvasWidth}" height="${canvasHeight}"><rect x="0" y="0" width="${canvasWidth}" height="${canvasHeight}" fill="#ffffff"/>${allXml.join(
    ""
  )}</svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg, "utf-8").toString("base64")}`;
}

// ---- 問題パース ----

type Question = {
  category: string;
  subCategory: string;
  title: string;
  questionText: string;
  imageDataUri: string | null;
  options: string[];
  correctAnswer: number;
  explanation: string[];
  difficulty: number;
  status: string;
  originalityNote: string;
};

function parseImageArea(area: string): string | null {
  const rowMatches = [...area.matchAll(/<div class="imgrow">([\s\S]*?)<\/div>\s*(?=<div class="imgrow">|<div class="choices">|$)/g)];
  if (rowMatches.length > 0) {
    const rows = rowMatches.map((m) => parseFiguresInRow(m[1]));
    return composeImage(rows);
  }
  const svgMatch = area.match(/<svg([^>]*)>([\s\S]*?)<\/svg>/);
  if (svgMatch) {
    const [, attrs, inner] = svgMatch;
    return composeImage([[{ kind: "svg", attrs, inner, caption: null }]]);
  }
  return null;
}

function parseFile(srcPath: string): Question[] {
  const raw = readFileSync(srcPath, "utf-8");

  // h2.partセクション見出し＋（あれば）セクション直後の共有SVGを、区切り位置ごとに拾う。
  const sectionRe = /<h2 class="part">パート\d+：(.+?)（\d+題）<\/h2>\n(?:<p class="note">[\s\S]*?<\/p>\n)?/g;
  type Section = { title: string; startIdx: number; sharedImage: string | null };
  const sections: Section[] = [];
  for (const m of raw.matchAll(sectionRe)) {
    const title = m[1].trim();
    const afterIdx = (m.index ?? 0) + m[0].length;
    const nextQIdx = raw.indexOf("<!-- Q", afterIdx);
    const between = raw.slice(afterIdx, nextQIdx === -1 ? afterIdx : nextQIdx);
    const svgMatch = between.match(/<svg([^>]*)>([\s\S]*?)<\/svg>/);
    const sharedImage = svgMatch ? composeImage([[{ kind: "svg", attrs: svgMatch[1], inner: svgMatch[2], caption: null }]]) : null;
    sections.push({ title, startIdx: m.index ?? 0, sharedImage });
  }

  function titleFor(idx: number): string {
    let current = sections[0]?.title ?? "";
    let currentShared: string | null = sections[0]?.sharedImage ?? null;
    for (const s of sections) {
      if (s.startIdx <= idx) {
        current = s.title;
        currentShared = s.sharedImage;
      } else break;
    }
    return current;
  }
  function sharedImageFor(idx: number): string | null {
    let currentShared: string | null = null;
    for (const s of sections) {
      if (s.startIdx <= idx) currentShared = s.sharedImage;
      else break;
    }
    return currentShared;
  }

  // ブロック単位で分割してから個別にパースする（一部の問題は選択肢が図そのもの＝
  // <div class="choices">を持たないため、1本のグローバル正規表現では前後のブロックを
  // 誤って飲み込んでしまう問題があったため、この方式に変更した）。
  const markerParts = raw.split(/\n<!-- Q(\d+) -->\n/);
  const blocks: { num: string; text: string }[] = [];
  for (let i = 1; i < markerParts.length; i += 2) {
    blocks.push({ num: markerParts[i], text: markerParts[i + 1] });
  }

  const imageByProblemNum = new Map<string, string | null>();
  const questions: Question[] = [];
  const dist: Record<number, number> = {};
  let count = 0;

  for (const block of blocks) {
    const problemNum = block.num;
    const qStart = block.text.indexOf('<div class="q">');
    const idx = (raw.indexOf(`<!-- Q${problemNum} -->`)) + qStart;

    const qtextMatch = block.text.match(/<div class="qtext">([\s\S]+?)<\/div>\n/);
    if (!qtextMatch) throw new Error(`問題${problemNum}: qtext not found`);
    const qtextRaw = qtextMatch[1];
    const afterQtext = block.text.slice((qtextMatch.index ?? 0) + qtextMatch[0].length);

    const detailsIdx = afterQtext.indexOf("<details>");
    if (detailsIdx === -1) throw new Error(`問題${problemNum}: <details> not found`);
    const preDetails = afterQtext.slice(0, detailsIdx);
    const afterDetails = afterQtext.slice(detailsIdx);

    const ansMatch = afterDetails.match(
      /<details><summary>解答＆解説<\/summary>\n<div class="ans">\n([\s\S]+?)\n<\/div>\n<\/details>/
    );
    if (!ansMatch) throw new Error(`問題${problemNum}: ans block not found`);
    const ansHtmlRaw = ansMatch[1];

    const choicesMatch = preDetails.match(/<div class="choices">([\s\S]*?)<\/div>\s*$/);
    let options: string[];
    let imageAreaText: string;

    if (choicesMatch) {
      // 通常型: <div class="choices">にテキストの選択肢がある
      imageAreaText = preDetails.slice(0, choicesMatch.index ?? preDetails.length);
      options = [];
      for (const cm of choicesMatch[1].matchAll(/<div>(\d+)\.\s*(.+?)<\/div>/g)) {
        options.push(cm[2].trim());
      }
    } else {
      // 画像選択型: 選択肢そのものが図（最後のimgrowの番号付きfigcaption）になっている
      imageAreaText = preDetails;
      const rowMatches = [...imageAreaText.matchAll(/<div class="imgrow">([\s\S]*?)<\/div>\s*(?=<div class="imgrow">|$)/g)];
      if (rowMatches.length === 0) throw new Error(`問題${problemNum}: no choices div and no imgrow found`);
      const lastRowFigs = parseFiguresInRow(rowMatches[rowMatches.length - 1][1]);
      options = lastRowFigs.map((f, i) => f.caption ?? String(i + 1));
    }
    if (options.length < 2 || options.length > 5) {
      throw new Error(`問題${problemNum}: unexpected option count ${options.length}`);
    }

    let imageDataUri = parseImageArea(imageAreaText);
    if (!imageDataUri) {
      const refMatch = qtextRaw.match(/問題(\d+)と同じ/);
      if (refMatch && imageByProblemNum.has(refMatch[1])) {
        imageDataUri = imageByProblemNum.get(refMatch[1])!;
      } else {
        imageDataUri = sharedImageFor(idx);
      }
    }
    imageByProblemNum.set(problemNum, imageDataUri);
    count++;

    const correctMatch = ansHtmlRaw.match(/正解は<b>(\d+)/);
    if (!correctMatch) throw new Error(`問題${problemNum}: could not find 正解は<b>N pattern`);
    const correctOldIdx = Number(correctMatch[1]) - 1;
    if (correctOldIdx < 0 || correctOldIdx >= options.length) {
      throw new Error(`問題${problemNum}: correct index out of range`);
    }
    const correctText = options[correctOldIdx];

    const tagged = options.map((text, i) => ({ text, isCorrect: i === correctOldIdx }));
    const uniqueTexts = new Set(tagged.map((t) => t.text));
    if (uniqueTexts.size !== tagged.length) throw new Error(`問題${problemNum}: duplicate option text`);
    const shuffled = shuffle(tagged);
    const newCorrectIdx = shuffled.findIndex((o) => o.isCorrect);
    dist[newCorrectIdx] = (dist[newCorrectIdx] ?? 0) + 1;

    const newAnsHtml = ansHtmlRaw.replace(
      /(正解は<b>)(\d+)((?:（[^）]+）)?・・・（答）<\/b>となります。)/,
      (_all, prefix, _oldNum, suffix) => `${prefix}${newCorrectIdx + 1}${suffix}`
    );
    const withoutTable = newAnsHtml.replace(/<table>[\s\S]*?<\/table>/g, "");
    const explanation = withoutTable
      .split(/<br>|\n{2,}/)
      .map((line) => stripTags(line).trim())
      .filter(Boolean);

    questions.push({
      category: "tgweb_traditional_math",
      subCategory: "図形問題",
      title: titleFor(idx),
      questionText: stripTags(qtextRaw).trim(),
      imageDataUri,
      options: shuffled.map((o) => o.text),
      correctAnswer: newCorrectIdx,
      explanation,
      difficulty: 3,
      status: "published",
      originalityNote: "オリジナルで書き下ろした図形問題（既存記事等からの引用なし）。",
    });
  }

  console.log(`${srcPath}: ${count} questions parsed. correct_answer distribution:`, dist);
  return questions;
}

function main() {
  const all = SRC_PATHS.flatMap(parseFile);
  console.log(`Built ${all.length} questions total.`);
  const withImg = all.filter((q) => q.imageDataUri).length;
  console.log(`  with image: ${withImg}, without image: ${all.length - withImg}`);
  writeFileSync(
    new URL("./seed_tgweb_zukei_2_3.json", import.meta.url),
    JSON.stringify({ questions: all }, null, 2)
  );
  console.log("Wrote scripts/seed_tgweb_zukei_2_3.json");
}

main();
