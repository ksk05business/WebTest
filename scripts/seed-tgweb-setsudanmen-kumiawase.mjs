// 一度きりの投入スクリプト（コミットしない）。
// content: "C:\Users\Keisuke Fukui\Downloads\tgweb_setsudanmen_kumiawase.html"
// パート1: 立方体の切断面（8問） / パート2: 組み合わせると直方体になるブロック選択（8問）
import fs from "node:fs";

const SRC = "C:/Users/Keisuke Fukui/Downloads/tgweb_setsudanmen_kumiawase.html";
const html = fs.readFileSync(SRC, "utf-8");
const qBlocksRaw = html.split('<div class="q">').slice(1);

function stripTags(s) {
  return s.replace(/<[^>]+>/g, "").trim();
}

function seededShuffle(arr, seed) {
  // 決定論的シャッフル（mulberry32）
  let a = seed;
  function rnd() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const out = arr.map((v, i) => ({ v, k: rnd() }));
  out.sort((x, y) => x.k - y.k);
  return out.map((x) => x.v);
}

function toDataUri(svg) {
  // data URI単体で描画するにはxmlns必須（HTML内埋め込みSVGにはHTMLパーサーが暗黙に付与するため
  // 元ファイルには付いていないが、<img src="data:image/svg+xml,...">では明示しないと描画されない）。
  const withNs = /xmlns=/.test(svg) ? svg : svg.replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" ');
  return "data:image/svg+xml;base64," + Buffer.from(withNs, "utf-8").toString("base64");
}

const SHAPE_VERTEX = { 三角形: 3, 四角形: 4, 五角形: 5, 六角形: 6 };

// ---------- パート1: 切断面 ----------
const part1 = [];
for (let i = 0; i < 8; i++) {
  const b = qBlocksRaw[i];
  const qtext = stripTags(b.match(/<div class="qtext">([\s\S]*?)<\/div>/)[1]);
  const mainFig = b.match(/<div class="figrow"><div class="mainfig">([\s\S]*?)<\/div><\/div>/)[1];
  const mainSvg = mainFig.match(/<svg[\s\S]*?<\/svg>/)[0];
  const choicesText = stripTags(b.match(/<div class="choices">([\s\S]*?)<\/div>/)[1]);
  // "A：四角形　B：五角形　C：六角形　D：三角形" 形式をパース
  const pairs = choicesText.split("　").map((s) => {
    const [label, text] = s.split("：");
    return { label: label.trim(), text: text.trim() };
  });
  const ansBlock = b.match(/<div class="ans">([\s\S]*?)<\/div>/)[1];
  const correctLabel = ansBlock.match(/正解：([A-D])/)[1];
  const correctPair = pairs.find((p) => p.label === correctLabel);
  const optionTexts = pairs.map((p) => p.text);
  const shuffled = seededShuffle(optionTexts, 1000 + i);
  const correctIndex = shuffled.indexOf(correctPair.text);

  const vertexCount = SHAPE_VERTEX[correctPair.text];
  const others = shuffled.filter((_, idx) => idx !== correctIndex);
  const explanation = [
    `3点P・Q・Rを通る平面で立方体を切断すると、切り口の図形の頂点（角）の数は、その平面が立方体の辺と交わる点の数と一致する。この問題ではP・Q・Rを通る平面が辺と交わる点は${vertexCount}個なので、切り口は${correctPair.text}になる。`,
    `${others.join("・")}は、いずれもこの断面の頂点の数（${vertexCount}個）と一致しないため誤り。`,
  ];

  part1.push({
    category: "tgweb_traditional_math",
    sub_category: "図形問題",
    title: "立方体の切断面",
    question_text: qtext,
    options: shuffled,
    correct_answer: correctIndex,
    explanation,
    difficulty: 3,
    image_data_uri: toDataUri(mainSvg),
    is_mock_only: i < 3 ? 1 : 0,
  });
}

// ---------- パート2: 組み合わせ ----------
const part2 = [];
const choiceRe =
  /<div class="choice"><div class="clabel">([A-D])<\/div><div class="pairwrap"><div class="piece">([\s\S]*?)<\/div><div class="plus">＋<\/div><div class="piece">([\s\S]*?)<\/div><\/div><\/div>/g;

const PIECE_W = 130;
const PIECE_H = 170;
const PLUS_W = 36;
const LABEL_H = 28;
const CELL_W = PIECE_W * 2 + PLUS_W;
const CELL_H = LABEL_H + PIECE_H;
const PAD = 16;
const GAP = 20;
const TOTAL_W = PAD * 2 + CELL_W * 2 + GAP;
const TOTAL_H = PAD * 2 + CELL_H * 2 + GAP;

function nestedSvg(rawSvgInner, viewBox, x, y, w, h) {
  return `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="${viewBox}">${rawSvgInner}</svg>`;
}

function buildComposite(choices) {
  // choices: [{label(NEW), piece1Svg, piece2Svg}, ...] 4件、A,B,C,D順に並んでいる前提
  let body = "";
  choices.forEach((c, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x0 = PAD + col * (CELL_W + GAP);
    const y0 = PAD + row * (CELL_H + GAP);

    const svg1Tag = c.piece1Svg.match(/<svg[^>]*viewBox="([^"]+)"[^>]*>/)[1];
    const svg1Inner = c.piece1Svg.replace(/<svg[^>]*>/, "").replace(/<\/svg>$/, "");
    const svg2Tag = c.piece2Svg.match(/<svg[^>]*viewBox="([^"]+)"[^>]*>/)[1];
    const svg2Inner = c.piece2Svg.replace(/<svg[^>]*>/, "").replace(/<\/svg>$/, "");

    body += `<text x="${x0 + CELL_W / 2}" y="${y0 + 19}" font-size="17" font-weight="bold" text-anchor="middle" fill="#154a52" font-family="Hiragino Kaku Gothic ProN, Yu Gothic, sans-serif">${c.label}</text>`;
    body += nestedSvg(svg1Inner, svg1Tag, x0, y0 + LABEL_H, PIECE_W, PIECE_H);
    body += `<text x="${x0 + PIECE_W + PLUS_W / 2}" y="${y0 + LABEL_H + PIECE_H / 2 + 7}" font-size="22" text-anchor="middle" fill="#888">＋</text>`;
    body += nestedSvg(svg2Inner, svg2Tag, x0 + PIECE_W + PLUS_W, y0 + LABEL_H, PIECE_W, PIECE_H);
    body += `<rect x="${x0 - 6}" y="${y0}" width="${CELL_W + 12}" height="${CELL_H + 6}" fill="none" stroke="#ddd" stroke-width="1.5" rx="8"/>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${TOTAL_W} ${TOTAL_H}" width="${TOTAL_W}" height="${TOTAL_H}"><rect x="0" y="0" width="${TOTAL_W}" height="${TOTAL_H}" fill="#fafafa"/>${body}</svg>`;
}

for (let i = 0; i < 8; i++) {
  const b = qBlocksRaw[8 + i];
  const qtext = stripTags(b.match(/<div class="qtext">([\s\S]*?)<\/div>/)[1]);
  const origChoices = [];
  let m;
  choiceRe.lastIndex = 0;
  while ((m = choiceRe.exec(b))) {
    origChoices.push({ label: m[1], piece1Svg: m[2].match(/<svg[\s\S]*?<\/svg>/)[0], piece2Svg: m[3].match(/<svg[\s\S]*?<\/svg>/)[0] });
  }
  if (origChoices.length !== 4) throw new Error(`Q${9 + i}: choice count mismatch (${origChoices.length})`);

  const ansBlock = b.match(/<div class="ans">([\s\S]*?)<\/div>/)[1];
  const correctLabelOrig = ansBlock.match(/正解：([A-D])/)[1];
  const chunks = ansBlock
    .replace(/^[\s\S]*?正解：[A-D]\s*<br>/, "")
    .split(/<br>/)
    .map((s) => stripTags(s))
    .filter(Boolean);
  // 各chunk中に埋め込まれた「{ラベル}の/は」を検出し、それより前を導入文（intro）、
  // それ以降を本文（rest）として分離する。1つ目のchunkのみ導入文（完成する直方体は…）を含む。
  let intro = "";
  const reasonByOrigLabel = {};
  for (const s of chunks) {
    const mm = s.match(/^([\s\S]*?)([A-D])(の|は)([\s\S]*)$/);
    if (!mm) throw new Error(`Q${9 + i}: unexpected sentence format: ${s}`);
    const [, pre, label, particle, rest] = mm;
    if (pre) intro = pre;
    reasonByOrigLabel[label] = { particle, rest };
  }
  if (Object.keys(reasonByOrigLabel).length !== 4) {
    throw new Error(`Q${9 + i}: reason count mismatch`);
  }

  // シャッフル: origChoicesの並び順自体をシャッフルし、新しいラベルA〜Dを再付与
  const shuffledOrder = seededShuffle(origChoices, 2000 + i);
  const newLabels = ["A", "B", "C", "D"];
  const relabeled = shuffledOrder.map((c, idx) => ({ ...c, newLabel: newLabels[idx] }));
  const correctIndex = relabeled.findIndex((c) => c.label === correctLabelOrig);

  const explanation = [];
  const correctReason = reasonByOrigLabel[correctLabelOrig];
  explanation.push(`${intro}${relabeled[correctIndex].newLabel}${correctReason.particle}${correctReason.rest}`);
  relabeled.forEach((c, idx) => {
    if (idx === correctIndex) return;
    const r = reasonByOrigLabel[c.label];
    explanation.push(`${c.newLabel}${r.particle}${r.rest}`);
  });

  const compositeSvg = buildComposite(relabeled.map((c) => ({ label: c.newLabel, piece1Svg: c.piece1Svg, piece2Svg: c.piece2Svg })));

  part2.push({
    category: "tgweb_traditional_math",
    sub_category: "図形問題",
    title: "ブロックの組み合わせ",
    question_text: qtext,
    options: ["A", "B", "C", "D"],
    correct_answer: correctIndex,
    explanation,
    difficulty: 4,
    image_data_uri: toDataUri(compositeSvg),
    is_mock_only: i < 3 ? 1 : 0,
  });
}

const all = [...part1, ...part2];
fs.writeFileSync("scripts/seed_tgweb_setsudanmen_kumiawase.json", JSON.stringify({ questions: all }, null, 2));

console.log("part1 count:", part1.length, "part2 count:", part2.length);
part1.forEach((q, i) => console.log("P1", i + 1, "correctIdx", q.correct_answer, "options", q.options, "mock", q.is_mock_only));
part2.forEach((q, i) => console.log("P2", i + 1, "correctIdx", q.correct_answer, "mock", q.is_mock_only, "img bytes", q.image_data_uri.length));
console.log("sample P2 explanation:", JSON.stringify(part2[0].explanation, null, 2));
console.log("sample P1 explanation:", JSON.stringify(part1[0].explanation, null, 2));
