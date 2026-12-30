// TG-WEB「英語」に新設する「空欄補充」単元へ、ユーザー提供の2ファイル（第1〜30問／第31〜50問、
// 計50問）を投入するパーサースクリプト。
// → category: tgweb_english, sub_category: 空欄補充（新設。src/data/practiceUnits.tsに
//   tgweb_common_fillblank_en として追加済み）
//
// 各問題は「**第N問**」見出し→問題文（【　　】が空欄）→選択肢1〜5→「【解答＆解説】」→
// 「正解はK・・・（答）です。」+ 解説文、という固定フォーマット。
// 選択肢は元ファイルの正解位置に偏りがあるため、DB投入前に必ずシャッフルしてcorrectAnswerを
// 再計算する（question-bankスキルの既定フロー）。
//
// 実行: node scripts/seed-tgweb-english-fillblank-50.mts
// → scripts/seed_tgweb_english_fillblank_50.json を生成（コミットしない）。

import { readFileSync, writeFileSync } from "node:fs";

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const SOURCES = [
  "C:\\Users\\Keisuke Fukui\\Downloads\\空欄補充問題30題_TOEIC700-800.md",
  "C:\\Users\\Keisuke Fukui\\Downloads\\空欄補充問題20題_続編_TOEIC700-800.md",
];

type Question = {
  category: string;
  subCategory: string;
  questionText: string;
  options: string[];
  correctAnswer: number;
  explanation: string[];
  difficulty: number;
  status: string;
  originalityNote: string;
};

const BLOCK_RE =
  /\*\*第(\d+)問\*\*\n([\s\S]+?)\n\n1\.\s*(.+)\n2\.\s*(.+)\n3\.\s*(.+)\n4\.\s*(.+)\n5\.\s*(.+)\n\n【解答＆解説】\n(正解は(\d)・・・（答）です。[\s\S]+?)(?=\n\n---|\n*$)/g;

function main() {
  const results: Question[] = [];

  for (const src of SOURCES) {
    const raw = readFileSync(src, "utf-8");
    let count = 0;
    for (const m of raw.matchAll(BLOCK_RE)) {
      const [, num, questionText, o1, o2, o3, o4, o5, explanationText, correctStr] = m;
      const originalOptions = [o1, o2, o3, o4, o5];
      const correctIndex = Number(correctStr) - 1;
      const correctText = originalOptions[correctIndex];

      // シャッフルしてから、正解テキストの新しい位置を探す。
      const shuffled = shuffle(originalOptions);
      const newCorrectIndex = shuffled.indexOf(correctText);

      // 元の解説文冒頭「正解はK・・・（答）です。」はシャッフル前の選択肢番号を指しており、
      // シャッフル後は誤った番号になってしまうため取り除き、選択肢の中身（テキスト）で
      // 言い換えた一文に置き換える（シャッフル順に依存しない）。
      const reasoningOnly = explanationText
        .trim()
        .replace(/^正解は\d・・・（答）です。\s*/, "")
        .replace(/\s+/g, " ");

      results.push({
        category: "tgweb_english",
        subCategory: "空欄補充",
        questionText: questionText.trim(),
        options: shuffled,
        correctAnswer: newCorrectIndex,
        explanation: [reasoningOnly, `正解は「${correctText}」です。`],
        difficulty: 3,
        status: "published",
        originalityNote: "ユーザー提供のオリジナル問題（TOEIC700〜800レベル・空欄補充）。市販教材・書籍からの引用なし。",
      });
      count++;
    }
    console.log(`${src}: parsed ${count} questions.`);
  }

  console.log(`Total: ${results.length} questions.`);
  writeFileSync("scripts/seed_tgweb_english_fillblank_50.json", JSON.stringify({ questions: results }, null, 2), "utf-8");
  console.log("Wrote scripts/seed_tgweb_english_fillblank_50.json");
}

main();
