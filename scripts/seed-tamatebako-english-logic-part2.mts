// 玉手箱英語「論理的読解（GAB形式）」に、Part2追加分（長文11〜30、20長文×3設問=60問）を
// 投入するためのパーサースクリプト。
// ソース: C:\Users\Keisuke Fukui\Downloads\玉手箱_論理的読解_問題集_Part2.md
// 既存のGAB形式問題（passage_group_id 31〜、Part1相当）と同じ固定3択
// （A: TRUE / B: UNTRUE / C: CANNOT SAY）形式のため、選択肢のシャッフルは行わない
// （選択肢自体がラベルであり、テキストのシャッフルではなく正解の分布に意味があるため）。
//
// 実行: node scripts/seed-tamatebako-english-logic-part2.mts
// → scripts/seed_tamatebako_english_logic_part2.json を生成（このJSON自体はコミットしない）。

import { readFileSync, writeFileSync } from "node:fs";

const SRC_PATH = "C:\\Users\\Keisuke Fukui\\Downloads\\玉手箱_論理的読解_問題集_Part2.md";

const FIXED_OPTIONS = ["TRUE", "UNTRUE", "CANNOT SAY"];
const LETTER_TO_INDEX: Record<string, number> = { A: 0, B: 1, C: 2 };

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

function main() {
  const raw = readFileSync(SRC_PATH, "utf-8");

  const parts = raw.split(/\n## 長文(\d+)：(.+?)\n/);
  const blocks: { num: string; title: string; text: string }[] = [];
  for (let i = 1; i < parts.length; i += 3) {
    let text = parts[i + 2];
    const summaryIdx = text.indexOf("\n## 解答一覧");
    if (summaryIdx !== -1) text = text.slice(0, summaryIdx);
    blocks.push({ num: parts[i], title: parts[i + 1].trim(), text });
  }

  console.log(`Found ${blocks.length} passage blocks.`);

  const allQuestions: Question[] = [];
  let nextGroupId = 11001;

  for (const block of blocks) {
    const { num, title, text } = block;

    const passageMatch = text.match(/\*\*本文：\*\*\n([\s\S]+?)\n\n\*\*設問1：\*\*/);
    if (!passageMatch) throw new Error(`長文${num}: passage not found`);
    const passage = passageMatch[1].trim();

    const qRe =
      /\*\*設問(\d)：\*\* (.+?)\n正解は \*\*([A-C])\. (?:TRUE|UNTRUE|CANNOT SAY)（.+?）\*\* です。(.+?)\n/g;
    const questions: { qnum: string; statement: string; letter: string; explanation: string }[] = [];
    let qm: RegExpExecArray | null;
    while ((qm = qRe.exec(text))) {
      const [, qnum, statement, letter, explanation] = qm;
      questions.push({ qnum, statement: statement.trim(), letter, explanation: explanation.trim() });
    }
    if (questions.length !== 3) {
      throw new Error(`長文${num}: expected 3 questions, got ${questions.length}`);
    }

    const groupId = nextGroupId++;

    for (const q of questions) {
      const correctIdx = LETTER_TO_INDEX[q.letter];
      if (correctIdx === undefined) throw new Error(`長文${num} 設問${q.qnum}: bad letter ${q.letter}`);

      allQuestions.push({
        category: "tamatebako_english",
        subCategory: "論理的読解（GAB形式）",
        title,
        questionText: `${passage}\n\n【設問】\n${q.statement}`,
        options: [...FIXED_OPTIONS],
        correctAnswer: correctIdx,
        explanation: [q.explanation],
        difficulty: 3,
        status: "published",
        originalityNote: "史実・一般知識をもとに独自に書き下ろしたオリジナルの文章（既存の書籍・記事等からの引用なし）。",
        passageGroupId: groupId,
      });
    }
  }

  console.log(`Built ${allQuestions.length} questions across ${nextGroupId - 11001} passage groups.`);

  const dist: Record<number, number> = {};
  allQuestions.forEach((q) => (dist[q.correctAnswer] = (dist[q.correctAnswer] ?? 0) + 1));
  console.log("correct_answer distribution:", dist);

  writeFileSync(
    new URL("./seed_tamatebako_english_logic_part2.json", import.meta.url),
    JSON.stringify({ questions: allQuestions }, null, 2)
  );
  console.log("Wrote scripts/seed_tamatebako_english_logic_part2.json");
}

main();
