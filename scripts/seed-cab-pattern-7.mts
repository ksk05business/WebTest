// CABの「法則性」練習問題（セット7・全30問）を、既存90問（セット1〜3, 5〜6）と
// 同じ形式（1問=1枚の合成SVG画像をimage_data_uriとして保持、選択肢はA〜Eのラベルのみ）で
// D1に投入する一度きりのスクリプト。
//
// 事前に scripts/verify-cab-pattern-7.mts（色別の図形個数を自動集計）と
// scripts/verify-cab-pattern-7-structural.mts（パネル数・選択肢数・重複チェック）で
// 全30問を機械的に検証済み。増減パターン(問題23〜30)で以下の不整合を検出した:
//   - 問題26: panelsが4個しかない(5個目が欠落)。さらにオレンジ・黒の個数が
//             解説文の数列(オレンジ1→4→7→10→13、黒1→5→9→13→17)と実際の描画個数
//             (オレンジ1→6→→10、黒3→4→→5)が食い違っている。投入対象から除外する。
//   - 問題29: 解説文の数列(3→7→11→15→19)に対し、実際の描画個数はpanel4=17・panel5=20で
//             一致せず、かつ選択肢(4〜8個)も期待値11個と一致するものが無い。除外する。
//   - 問題28: 解答はCとされているが、実際のカタラン数列(1,1,2,5,14)の3コマ目の期待値は
//             2個であり、選択肢Bが2個・選択肢Cは3個。正解をB(選択肢の並び順は投入前なので
//             元のラベル)に訂正する。
//   - 問題30: 解答はCとされているが、期待値(1,3,7,13,21の3コマ目=7個)は選択肢Bの内容で、
//             選択肢Cは9個。正解をBに訂正する。
import { readFileSync, writeFileSync } from "node:fs";

const SOURCE = "C:/Users/Keisuke Fukui/Downloads/cab_pattern_practice_7.html";
const EXISTING_DB_EXPORT = "scripts/tmp-existing-pattern-7.json";
const EXPECTED_COUNT = 30;

const EXCLUDED_PROBLEMS = new Set<number>([26, 29]);
const CORRECT_ANSWER_OVERRIDES: Record<number, string> = { 28: "B", 30: "B" };

const BOX = 90;
const TOP_PITCH = 88.5;
const CHOICE_GAP = 16;
const CHOICE_PITCH = BOX + CHOICE_GAP;
const ROW2_Y = 140;
const CANVAS_HEIGHT = ROW2_Y + BOX;
const QMARK_FONT_SIZE = 28;
const LABEL_FONT_SIZE = 15;

type ParsedProblem = {
  num: number;
  section: string;
  isAdvanced: boolean;
  panels: (string | null)[];
  choices: { label: string; svgInner: string }[];
  correctLabel: string;
  explanation: string;
};

function parseFile(path: string): ParsedProblem[] {
  const html = readFileSync(path, "utf8");

  const sectionMarkers: { index: number; name: string }[] = [];
  for (const m of html.matchAll(/<h2 class="section">([^(<]+)/g)) {
    sectionMarkers.push({ index: m.index!, name: m[1].trim() });
  }
  function sectionFor(index: number): string {
    let name = "";
    for (const s of sectionMarkers) {
      if (s.index < index) name = s.name;
      else break;
    }
    return name;
  }

  const problemPattern =
    /<div class="problem-head"><span class="qnum">問題(\d+)<\/span>(<span class="badge-adv">応用<\/span>)?<\/div>\s*<div class="panels">([\s\S]*?)<\/div>\s*<div class="choices">([\s\S]*?)<\/div>\s*<details><summary>[^<]*<\/summary><div class="answer-body">解答:<span class="ans">([A-E])<\/span><br>([\s\S]*?)<\/div><\/details>/g;

  const results: ParsedProblem[] = [];
  for (const m of html.matchAll(problemPattern)) {
    const num = Number(m[1]);
    const isAdvanced = Boolean(m[2]);
    const panelsHtml = m[3];
    const choicesHtml = m[4];
    const correctLabel = m[5];
    const explanationRaw = m[6];

    const panels: (string | null)[] = [];
    const panelPattern = /<div class="pbox( qmark)?">(?:<svg width="90" height="90">([\s\S]*?)<\/svg>)?\?*<\/div>/g;
    for (const pm of panelsHtml.matchAll(panelPattern)) {
      panels.push(pm[1] ? null : pm[2]);
    }
    if (panels.length !== 5) {
      if (EXCLUDED_PROBLEMS.has(num)) {
        console.log(`問${num}: panelsが${panels.length}個(既知の欠陥、除外対象なのでスキップ)`);
        continue;
      }
      throw new Error(`問${num}: 図形コマが5個ではありません (${panels.length}件、未知の欠陥)`);
    }

    const choices: { label: string; svgInner: string }[] = [];
    const choicePattern =
      /<div class="choice"><div class="choice-label">([A-E])<\/div><div class="cbox"><svg width="90" height="90">([\s\S]*?)<\/svg><\/div><\/div>/g;
    for (const cm of choicesHtml.matchAll(choicePattern)) {
      choices.push({ label: cm[1], svgInner: cm[2] });
    }
    if (choices.length < 2 || choices.length > 5) {
      throw new Error(`問${num}: 選択肢数が不正です (${choices.length}件)`);
    }

    const explanation = explanationRaw.replace(/<br\s*\/?>/g, "").trim();

    results.push({
      num,
      section: sectionFor(m.index!),
      isAdvanced,
      panels,
      choices,
      correctLabel,
      explanation,
    });
  }

  const filtered = results.filter((r) => !EXCLUDED_PROBLEMS.has(r.num));
  if (filtered.length !== EXPECTED_COUNT - EXCLUDED_PROBLEMS.size) {
    throw new Error(
      `${EXPECTED_COUNT - EXCLUDED_PROBLEMS.size}問のはずが${filtered.length}問しかパースできませんでした`
    );
  }
  return filtered;
}

function buildCompositeSvg(p: ParsedProblem): string {
  const topRowWidth = BOX + 4 * TOP_PITCH;
  const bottomRowWidth = p.choices.length * BOX + (p.choices.length - 1) * CHOICE_GAP;
  const canvasWidth = Math.max(topRowWidth, bottomRowWidth);

  const parts: string[] = [];
  parts.push(`<rect x="0" y="0" width="${canvasWidth}" height="${CANVAS_HEIGHT}" fill="#ffffff"/>`);

  p.panels.forEach((inner, i) => {
    const x = i * TOP_PITCH;
    parts.push(`<rect x="${x}" y="0" width="${BOX}" height="${BOX}" fill="#ffffff" stroke="#333333" stroke-width="1.5"/>`);
    if (inner === null) {
      const cx = x + BOX / 2;
      const cy = BOX / 2 + QMARK_FONT_SIZE * 0.35;
      parts.push(
        `<text x="${cx}" y="${cy}" font-size="${QMARK_FONT_SIZE}" font-weight="700" text-anchor="middle" fill="#9A9A9A">?</text>`
      );
    } else {
      parts.push(`<svg x="${x}" y="0" width="${BOX}" height="${BOX}">${inner}</svg>`);
    }
  });

  p.choices.forEach((choice, i) => {
    const x = i * CHOICE_PITCH;
    const labelCx = x + BOX / 2;
    const labelY = ROW2_Y - 8;
    parts.push(
      `<text x="${labelCx}" y="${labelY}" font-size="${LABEL_FONT_SIZE}" font-weight="700" text-anchor="middle" fill="#2B2B2B">${choice.label}</text>`
    );
    parts.push(
      `<rect x="${x}" y="${ROW2_Y}" width="${BOX}" height="${BOX}" fill="#ffffff" stroke="#333333" stroke-width="1.5"/>`
    );
    parts.push(`<svg x="${x}" y="${ROW2_Y}" width="${BOX}" height="${BOX}">${choice.svgInner}</svg>`);
  });

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${canvasWidth} ${CANVAS_HEIGHT}" width="${canvasWidth}" height="${CANVAS_HEIGHT}">${parts.join("")}</svg>`;
}

function sqlEscape(s: string): string {
  return s.replace(/'/g, "''");
}

let existingExplanations = new Set<string>();
try {
  const existingRows: { explanation: string }[] = JSON.parse(readFileSync(EXISTING_DB_EXPORT, "utf8"))[0].results;
  existingExplanations = new Set(existingRows.map((r) => JSON.parse(r.explanation)[0]));
  console.log(`既存問題の重複チェック用データ読み込み: ${existingExplanations.size}件`);
} catch {
  console.log("既存データの重複チェック用JSONが見つかりません（重複チェックはスキップ）");
}

const problems = parseFile(SOURCE);
console.log(`パース完了: ${problems.length}問（除外: 問題${[...EXCLUDED_PROBLEMS].join("・")}）`);

const hasAdvanced = problems.some((p) => p.isAdvanced);
const originalityNote = `ユーザー提供のオリジナル問題（CAB法則性の練習問題セット7、SVG図形の回転・移動・交互移動・増減パターン、${
  hasAdvanced ? "一部応用問題、" : ""
}5択）。市販教材・書籍からの引用なし。`;

const lines: string[] = [];
let totalCount = 0;
let dupCount = 0;

for (const p of problems) {
  if (existingExplanations.has(p.explanation)) {
    dupCount++;
    console.log(`[重複除外] 問${p.num}: 既存問題と説明文が完全一致するため除外します`);
    continue;
  }

  const correctLabel = CORRECT_ANSWER_OVERRIDES[p.num] ?? p.correctLabel;
  if (correctLabel !== p.correctLabel) {
    console.log(`[正解ラベル訂正] 問${p.num}: 選択肢${p.correctLabel}ではなく${correctLabel}が実際の図形個数と一致するため訂正します`);
  }

  const labels = ["A", "B", "C", "D", "E"].slice(0, p.choices.length);
  const correctContentIndex = p.choices.findIndex((c) => c.label === correctLabel);
  const order = p.choices.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const shuffledChoices = order.map((origIdx, newIdx) => ({
    label: labels[newIdx],
    svgInner: p.choices[origIdx].svgInner,
  }));
  const correctIndex = order.indexOf(correctContentIndex);

  const svg = buildCompositeSvg({ ...p, choices: shuffledChoices });
  const imageDataUri = `data:image/svg+xml;base64,${Buffer.from(svg, "utf8").toString("base64")}`;
  const options = shuffledChoices.map((c) => c.label);
  const lastLabel = options[options.length - 1];
  const questionText = `次の5つの図形の並びには、ある規則性があります。空欄（?）に当てはまる図形をA〜${lastLabel}の中から選びなさい。`;
  const title = `法則性（${p.section.replace(/\(\d+問\)/, "")}）`;
  const explanationJson = JSON.stringify([p.explanation]);
  const optionsJson = JSON.stringify(options);

  lines.push(
    `INSERT INTO questions (category, sub_category, title, question_text, image_data_uri, options, correct_answer, explanation, difficulty, status, originality_note, is_mock_only) VALUES ('cab_ability', '法則性', '${sqlEscape(
      title
    )}', '${sqlEscape(questionText)}', '${sqlEscape(imageDataUri)}', '${sqlEscape(optionsJson)}', ${correctIndex}, '${sqlEscape(
      explanationJson
    )}', ${p.isAdvanced ? 4 : 3}, 'published', '${sqlEscape(originalityNote)}', 0);`
  );
  totalCount++;
}

console.log(`\n投入対象: ${totalCount}問（重複除外: ${dupCount}件、データ不整合による除外: ${EXCLUDED_PROBLEMS.size}件）`);
writeFileSync("scripts/cab-pattern-7-seed.sql", lines.join("\n") + "\n", "utf8");
console.log(`SQL生成完了: scripts/cab-pattern-7-seed.sql (${lines.length}件)`);
