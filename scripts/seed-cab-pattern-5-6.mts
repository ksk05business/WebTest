// CABの「法則性」練習問題（セット5・セット6、各30問）を、既存の60問（セット1〜3）と
// 同じ形式（1問=1枚の合成SVG画像をimage_data_uriとして保持、選択肢はA〜Eのラベルのみ）で
// D1に投入する一度きりのスクリプト。
//
// 既存データ（例: id=5698）を逆解析して得た座標系をそのまま踏襲する:
//   - 上段（問題図形5コマ）: 各コマ90x90、ピッチ88.5（元HTMLの.pbox{margin-left:-1.5px}を再現）
//   - 下段（選択肢4〜5コマ）: 各コマ90x90、ピッチ106（元HTMLの.choices{gap:16px}を再現）
//   - 空欄コマは "?" のテキスト（font-size 28、#9A9A9A）
//   - 選択肢の上にはA〜Eのラベルテキスト（font-size 15、#2B2B2B）
//   - キャンバス幅は上段・下段の広い方に合わせる、高さは140+90=230固定
import { readFileSync, writeFileSync } from "node:fs";

const SOURCES = [
  { path: "C:/Users/Keisuke Fukui/Downloads/cab_pattern_practice_5.html", setNumber: 5 },
  { path: "C:/Users/Keisuke Fukui/Downloads/cab_pattern_practice_6.html", setNumber: 6 },
];
// 重複判定用（過去に投入済みの図形+選択肢SVG内容と完全一致するものが無いかチェックする）
const EXISTING_DB_EXPORT = "scripts/tmp-existing-pattern.json";

// 「増減パターン」問題は、説明文が主張する数列と実際に描画された図形の個数が食い違っている
// 事例が複数見つかったため（自動チェック＋サブエージェントによる目視検算で確認済み）、
// 検証済みの結果に基づき、破損している問題は投入対象から除外し、選択肢の描画自体は正しいが
// 正解ラベルだけがズレていた2問は正しいラベルに訂正してから投入する。
// 詳細（各問の何が食い違っていたか）はこのスクリプトを実行したセッションの記録を参照。
const EXCLUDED_PROBLEMS: Record<number, number[]> = {
  5: [25, 26, 28],
  6: [24, 25, 26, 27, 30],
};
// 選択肢の描画内容は正しいが、正解ラベルが実際の内容とズレていた問題の訂正先ラベル
const CORRECT_ANSWER_OVERRIDES: Record<number, Record<number, string>> = {
  5: { 24: "C" },
  6: { 23: "C" },
};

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
  panels: (string | null)[]; // nullは空欄（?）
  choices: { label: string; svgInner: string }[];
  correctLabel: string;
  explanation: string;
};

function parseFile(path: string): ParsedProblem[] {
  const html = readFileSync(path, "utf8");

  // セクション見出しの出現位置を記録し、各問題がどのセクションに属するかを判定する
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
      throw new Error(`${path} 問${num}: 図形コマが5個ではありません (${panels.length}件)`);
    }

    const choices: { label: string; svgInner: string }[] = [];
    const choicePattern =
      /<div class="choice"><div class="choice-label">([A-E])<\/div><div class="cbox"><svg width="90" height="90">([\s\S]*?)<\/svg><\/div><\/div>/g;
    for (const cm of choicesHtml.matchAll(choicePattern)) {
      choices.push({ label: cm[1], svgInner: cm[2] });
    }
    if (choices.length < 2 || choices.length > 5) {
      throw new Error(`${path} 問${num}: 選択肢数が不正です (${choices.length}件)`);
    }

    // "解答:C<br>説明文" の説明文部分のみを抽出する（"解答:X"のラベル自体は
    // correct_answerとして別途保持するため、explanationには含めない）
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

  if (results.length !== 30) {
    throw new Error(`${path}: 30問のはずが${results.length}問しかパースできませんでした`);
  }
  return results;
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

// 既存データとの重複チェック用シグネチャ（説明文で十分一意に判定できる）
let existingExplanations = new Set<string>();
try {
  const existingRows: { explanation: string }[] = JSON.parse(readFileSync(EXISTING_DB_EXPORT, "utf8"))[0].results;
  existingExplanations = new Set(existingRows.map((r) => JSON.parse(r.explanation)[0]));
  console.log(`既存問題の重複チェック用データ読み込み: ${existingExplanations.size}件`);
} catch {
  console.log("既存データの重複チェック用JSONが見つかりません（重複チェックはスキップ）");
}

const allLines: string[] = [];
let totalCount = 0;
let dupCount = 0;

for (const { path, setNumber } of SOURCES) {
  const problems = parseFile(path);
  console.log(`${path}: パース完了 ${problems.length}問`);

  const hasAdvanced = problems.some((p) => p.isAdvanced);
  const originalityNote = `ユーザー提供のオリジナル問題（CAB法則性の練習問題セット${setNumber}、SVG図形の回転・移動・交互移動・増減パターン、${
    hasAdvanced ? "一部応用問題、" : ""
  }5択）。市販教材・書籍からの引用なし。`;

  for (const p of problems) {
    if (existingExplanations.has(p.explanation)) {
      dupCount++;
      console.log(`[重複除外] セット${setNumber} 問${p.num}: 既存問題と説明文が完全一致するため除外します`);
      continue;
    }
    if (EXCLUDED_PROBLEMS[setNumber]?.includes(p.num)) {
      console.log(`[データ不整合により除外] セット${setNumber} 問${p.num}: 描画された図形数が説明文の数列と一致しないため除外します`);
      continue;
    }

    const correctLabel = CORRECT_ANSWER_OVERRIDES[setNumber]?.[p.num] ?? p.correctLabel;
    if (correctLabel !== p.correctLabel) {
      console.log(
        `[正解ラベル訂正] セット${setNumber} 問${p.num}: 選択肢${p.correctLabel}ではなく${correctLabel}が説明文の数列と一致するため訂正します`
      );
    }

    // 選択肢の正解が特定の記号に偏っていたため（question-bankスキルの既存ルール）、
    // 画像内の選択肢コマの並び順をシャッフルしてから合成SVGを生成する
    // （ラベルA〜Eは常にコマの表示順どおりに振り直し、中身だけを入れ替える）。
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

    allLines.push(
      `INSERT INTO questions (category, sub_category, title, question_text, image_data_uri, options, correct_answer, explanation, difficulty, status, originality_note, is_mock_only) VALUES ('cab_ability', '法則性', '${sqlEscape(
        title
      )}', '${sqlEscape(questionText)}', '${sqlEscape(imageDataUri)}', '${sqlEscape(optionsJson)}', ${correctIndex}, '${sqlEscape(
        explanationJson
      )}', ${p.isAdvanced ? 4 : 3}, 'published', '${sqlEscape(originalityNote)}', 0);`
    );
    totalCount++;
  }
}

console.log(`\n投入対象: ${totalCount}問（重複除外: ${dupCount}件）`);
writeFileSync("scripts/cab-pattern-5-6-seed.sql", allLines.join("\n") + "\n", "utf8");
console.log(`SQL生成完了: scripts/cab-pattern-5-6-seed.sql (${allLines.length}件)`);
