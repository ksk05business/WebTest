// TG-WEB従来型「推論」に、tgweb_suiron2.html・tgweb_suiron3.htmlの単一正解形式の問題
// （命題・論理以外の全タイプ：駅伝順位、リーグ戦、スケジュール、座席配置、発言・うそつき、
// 数量比較、対応関係、血縁関係、暗号・文字対応、集合(ベン図)）を投入するパーサースクリプト。
//
// 「解答は複数の場合もあります」形式の命題・論理問題（suiron2に5問、suiron3に4問、計9問）は
// 複数選択式のため、既存DBの慣例（正しい組み合わせを1つの選択肢として選ぶ5択形式に再構成し、
// 4つのもっともらしい誤った組み合わせを追加する）に合わせて別途手動で作成し、
// scripts/seed-tgweb-suiron-propositions.jsonとして用意した上でマージする。
//
// 実行: node scripts/seed-tgweb-suiron-2-3.mts
// → scripts/seed_tgweb_suiron_2_3.json を生成（コミットしない）。
// このスクリプト単体では命題・論理9問を含まない。手動作成分は
// scripts/merge-tgweb-suiron.mts で別途マージする。

import { readFileSync, writeFileSync } from "node:fs";

const SRC_PATHS = [
  "C:\\Users\\Keisuke Fukui\\Downloads\\tgweb_suiron2.html",
  "C:\\Users\\Keisuke Fukui\\Downloads\\tgweb_suiron3.html",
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

type Question = {
  category: string;
  subCategory: string;
  title: string | null;
  questionText: string;
  options: string[];
  correctAnswer: number;
  explanation: string[];
  difficulty: number;
  status: string;
  originalityNote: string;
};

function parseFile(srcPath: string): Question[] {
  const raw = readFileSync(srcPath, "utf-8");

  const blockRe =
    /<div class="q">\n<div class="qtitle">.*?<\/div>\n<div class="qtext">([\s\S]+?)<\/div>\n<div class="choices">\n((?:<div>.+?<\/div>\n)+)<\/div>\n<details><summary>解答＆解説<\/summary>\n<div class="ans">\n([\s\S]+?)\n<\/div>\n<\/details>\n<\/div>/g;

  const questions: Question[] = [];
  let total = 0;
  let skipped = 0;

  for (const m of raw.matchAll(blockRe)) {
    total++;
    const [, qtextRaw, choicesHtml, ansHtmlRaw] = m;

    if (qtextRaw.includes("解答は複数の場合もあります")) {
      skipped++;
      continue; // 命題・論理の複数選択形式は手動で別途作成する
    }

    const options: string[] = [];
    for (const cm of choicesHtml.matchAll(/<div>(\d+)\.\s*(.+?)<\/div>/g)) {
      options.push(cm[2].trim());
    }
    if (options.length < 2 || options.length > 5) {
      throw new Error(`unexpected option count ${options.length} in qtext="${qtextRaw.slice(0, 30)}"`);
    }

    const correctMatch = ansHtmlRaw.match(/(?:正解は|確実にいえるのは)<b>(\d+)/);
    if (!correctMatch) throw new Error(`could not find 正解は<b>N pattern for qtext="${qtextRaw.slice(0, 30)}"`);
    const correctOldIdx = Number(correctMatch[1]) - 1;
    if (correctOldIdx < 0 || correctOldIdx >= options.length) {
      throw new Error(`correct index out of range for qtext="${qtextRaw.slice(0, 30)}"`);
    }
    const correctText = options[correctOldIdx];

    const tagged = options.map((text, idx) => ({ text, isCorrect: idx === correctOldIdx }));
    const uniqueTexts = new Set(tagged.map((t) => t.text));
    if (uniqueTexts.size !== tagged.length) {
      throw new Error(`duplicate option text for qtext="${qtextRaw.slice(0, 30)}"`);
    }
    const shuffled = shuffle(tagged);
    const newCorrectIdx = shuffled.findIndex((o) => o.isCorrect);

    let newAnsHtml = ansHtmlRaw.replace(
      /(正解は<b>)(\d+)((?:（[^）]+）)?・・・（答）<\/b>となります。)/,
      (_all, prefix, _oldNum, suffix) => `${prefix}${newCorrectIdx + 1}${suffix}`
    );
    newAnsHtml = newAnsHtml.replace(
      /(確実にいえるのは<b>)(\d+)(<\/b>です。)/,
      (_all, prefix, _oldNum, suffix) => `${prefix}${newCorrectIdx + 1}${suffix}`
    );

    // 説明文中に埋め込まれた<table>（席順・対応表など）は、既存データの慣例に合わせて
    // 文章による説明のみを残し、表そのものは取り除く。
    const withoutTable = newAnsHtml.replace(/<table>[\s\S]*?<\/table>/g, "");

    // <table>除去後、直前直後に<br>が無く空行だけが残るケースがあるため、
    // <br>と連続する空行の両方を区切りとして分割する。
    const explanation = withoutTable
      .split(/<br>|\n{2,}/)
      .map((line) => stripTags(line).trim())
      .filter(Boolean);

    questions.push({
      category: "tgweb_traditional_math",
      subCategory: "推論",
      title: null,
      questionText: stripTags(qtextRaw).trim(),
      options: shuffled.map((o) => o.text),
      correctAnswer: newCorrectIdx,
      explanation,
      difficulty: 3,
      status: "published",
      originalityNote: "オリジナルで書き下ろした推論問題（既存記事等からの引用なし）。",
    });
  }

  console.log(`${srcPath}: ${total} blocks found, ${skipped} skipped (multi-select propositions), ${questions.length} parsed.`);
  return questions;
}

function main() {
  const all = SRC_PATHS.flatMap(parseFile);
  console.log(`Built ${all.length} questions total (excluding multi-select propositions).`);
  writeFileSync(
    new URL("./seed_tgweb_suiron_2_3.json", import.meta.url),
    JSON.stringify({ questions: all }, null, 2)
  );
  console.log("Wrote scripts/seed_tgweb_suiron_2_3.json");
}

main();
