// SPI「英語」に、SPI英語長文読解問題集_第3弾.md（ユーザー提供、Downloads配下、第3弾・
// 51題/問題21〜71）を投入するパーサースクリプト。
// → category: english, sub_category: 長文読解（英語）
//
// ソースは「## 問題NN」ごとに、本文（つぎの説明を読んで各問いに答えなさい。の直後）＋
// 設問3問（各問に選択肢A〜E、「正答を見る」の下に【正答】【解説】）という構成で、
// 既存のTG-WEB長文パーサー（scripts/seed-tgweb-english-reading-21-40.mts）と同様の方針で
// パースする。設問(3)は「① ② ③」の真偽選択肢リストを設問文に含む形式のため、既存DBの
// 長文読解問題（例: id=314〜316「The Four-Day Workweek」）と同じ見せ方（設問文の下に
// 空行を挟んで①②③を続ける）に正規化する。
//
// タイトルは本文に明記が無いため、内容に基づき本スクリプト内のTITLESマップで短い英語見出しを付与した
// （既存の長文読解問題のtitle欄の付け方に合わせる）。
// 既存データの最大passage_group_id（本番D1で16036）と衝突しないよう、20001始まりを使う。
//
// 管理者用問題追加API（POST /api/admin/questions）に送るJSONペイロードを生成するだけに留める。
// 実行: node scripts/seed-spi-english-reading-batch3.mts
// → scripts/seed_spi_english_reading_batch3.json を生成（コミットしない）。

import { readFileSync, writeFileSync } from "node:fs";

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const SRC = "C:\\Users\\Keisuke Fukui\\Downloads\\SPI英語長文読解問題集_第3弾.md";
const GROUP_ID_START = 20001;

const TITLES: Record<string, string> = {
  "21": "Circadian Rhythm and Jet Lag",
  "22": "Neuroplasticity",
  "23": "Global Supply Chains",
  "24": "Introversion and Extroversion",
  "25": "Antibiotic Resistance",
  "26": "Urbanization",
  "27": "The Rise of E-Commerce",
  "28": "The Video Game Industry",
  "29": "Water Scarcity",
  "30": "Employee Engagement",
  "31": "Gene Editing and CRISPR",
  "32": "The Global Coffee Trade",
  "33": "Social Media and Mental Health",
  "34": "Autonomous Vehicles",
  "35": "Biodiversity Loss",
  "36": "Remote Work and Productivity",
  "37": "The History of Vaccination",
  "38": "The Psychology of Impulse Buying",
  "39": "Three-Dimensional Printing",
  "40": "Nutrition Labeling",
  "41": "Geothermal Energy",
  "42": "Population Aging",
  "43": "Cybersecurity Threats",
  "44": "The History of Powered Flight",
  "45": "Bike-Sharing Programs",
  "46": "Employee Burnout",
  "47": "The History of Chocolate",
  "48": "Language Extinction",
  "49": "Water Desalination",
  "50": "Advertising Directed at Children",
  "51": "Hydropower",
  "52": "The History of Tea",
  "53": "Financial Literacy",
  "54": "Plastic Bag Bans",
  "55": "Remote Employee Monitoring",
  "56": "Noise Pollution",
  "57": "The History of Quarantine",
  "58": "Genetically Modified Crops",
  "59": "Urban Wildlife Adaptation",
  "60": "The History of Chess",
  "61": "Emotional Intelligence and Leadership",
  "62": "The Growth of Wind Power",
  "63": "The Panama Canal",
  "64": "Deep-Sea Mining",
  "65": "Planned Obsolescence",
  "66": "Vertical Farming",
  "67": "Groupthink",
  "68": "Subscription-Based Business Models",
  "69": "Fermentation",
  "70": "Attention Spans and Multitasking",
  "71": "Museum Conservation",
};

type Question = {
  category: string;
  subCategory: string;
  title: string;
  questionText: string;
  options: string[];
  correctAnswer: number;
  explanation: string[];
  difficulty: number;
  status: string;
  originalityNote: string;
  passageGroupId: number;
};

function letterToIndex(letter: string): number {
  return letter.charCodeAt(0) - "A".charCodeAt(0);
}

// 既存DBの表記（例: "① and ③"）に合わせ、"①and③" のようにスペースが省略された箇所を正規化する。
function normalizeOption(text: string): string {
  return text.replace(/(①|②|③)(and)/g, "$1 $2").replace(/(and)(①|②|③)/g, "$1 $2");
}

function main() {
  const raw = readFileSync(SRC, "utf-8");

  const parts = raw.split(/\n## 問題(\d+)\n/);
  const blocks: { num: string; text: string }[] = [];
  for (let i = 1; i < parts.length; i += 2) {
    const dashIdx = parts[i + 1].indexOf("\n\n---");
    const text = dashIdx === -1 ? parts[i + 1] : parts[i + 1].slice(0, dashIdx);
    blocks.push({ num: parts[i], text });
  }
  console.log(`Found ${blocks.length} passage blocks.`);
  if (blocks.length !== 51) throw new Error(`51問のはずが${blocks.length}問しか見つかりませんでした`);

  const introMarker = "つぎの説明を読んで各問いに答えなさい。\n\n";
  const subQRe =
    /\*\*\((\d)\)\s*([^\n]+?)\*\*\n([\s\S]*?)- A\.\s*([^\n]+)\n- B\.\s*([^\n]+)\n- C\.\s*([^\n]+)\n- D\.\s*([^\n]+)\n- E\.\s*([^\n]+)\n\n正答を見る\n【正答】([A-E])\.[^\n]*\n【解説】([^\n]+)/g;

  const questions: Question[] = [];
  let groupId = GROUP_ID_START;

  for (const block of blocks) {
    const title = TITLES[block.num];
    if (!title) throw new Error(`問題${block.num}: TITLESにタイトルがありません`);

    const introIdx = block.text.indexOf(introMarker);
    if (introIdx === -1) throw new Error(`問題${block.num}: 導入文が見つかりません`);
    const afterIntro = block.text.slice(introIdx + introMarker.length);
    const q1Idx = afterIntro.indexOf("**(1)");
    if (q1Idx === -1) throw new Error(`問題${block.num}: (1)が見つかりません`);
    const passage = afterIntro.slice(0, q1Idx).trim();
    const questionsArea = afterIntro.slice(q1Idx);

    const subs: { qnum: string; header: string; extra: string; options: string[]; correctIdx: number; explanation: string }[] =
      [];
    for (const m of questionsArea.matchAll(subQRe)) {
      const [, qnum, header, extra, a, b, c, d, e, letter, explanation] = m;
      subs.push({
        qnum,
        header: header.trim(),
        extra: extra.trim(),
        options: [a, b, c, d, e].map(normalizeOption),
        correctIdx: letterToIndex(letter),
        explanation: explanation.trim(),
      });
    }
    if (subs.length !== 3) {
      throw new Error(`問題${block.num}: 設問が3件見つかりませんでした（${subs.length}件）`);
    }
    for (let i = 0; i < 3; i++) {
      if (subs[i].qnum !== String(i + 1)) {
        throw new Error(`問題${block.num}: 設問順序の不一致（期待${i + 1}, 実際${subs[i].qnum}）`);
      }
    }

    const gId = groupId++;

    for (const s of subs) {
      const tagged = s.options.map((text, idx) => ({ text, isCorrect: idx === s.correctIdx }));
      const uniqueTexts = new Set(tagged.map((t) => t.text));
      if (uniqueTexts.size !== tagged.length) {
        throw new Error(`問題${block.num}(${s.qnum}): 選択肢に重複があります`);
      }
      const shuffled = shuffle(tagged);
      const newCorrectIdx = shuffled.findIndex((o) => o.isCorrect);

      const setsu = s.extra ? `${s.header}\n\n${s.extra}` : s.header;

      questions.push({
        category: "english",
        subCategory: "長文読解（英語）",
        title,
        questionText: `${passage}\n\n【設問】\n${setsu}`,
        options: shuffled.map((o) => o.text),
        correctAnswer: newCorrectIdx,
        explanation: [s.explanation],
        difficulty: 3,
        status: "published",
        originalityNote: "ユーザー提供のオリジナル書き下ろし長文（既存記事等からの引用なし）。",
        passageGroupId: gId,
      });
    }
  }

  console.log(`Built ${questions.length} questions across ${groupId - GROUP_ID_START} passages.`);
  writeFileSync(
    new URL("./seed_spi_english_reading_batch3.json", import.meta.url),
    JSON.stringify({ questions }, null, 2)
  );
  console.log("Wrote scripts/seed_spi_english_reading_batch3.json");
}

main();
