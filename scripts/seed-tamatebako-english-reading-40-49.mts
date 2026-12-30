// 玉手箱英語「長文読解（IMAGES形式）」に、問題40〜49（10長文×3設問=30問）を追加投入するための
// パーサースクリプト。ソース: C:\Users\Keisuke Fukui\Downloads\tamatebako_reading_comprehension_40-49.md
// scripts/seed-tamatebako-english-reading-11-30.mtsと同じ形式（1長文3設問・選択肢5つ）・同じ変換方式。
//
// 本番D1の既存データ（このsub_category）はmax passage_group_id=14109のため、今回は14110始まりを使う。
//
// 実行: node scripts/seed-tamatebako-english-reading-40-49.mts
// → scripts/seed_tamatebako_english_40_49.json を生成（コミットしない）。

import { readFileSync, writeFileSync } from "node:fs";

const SRC_PATH = "C:\\Users\\Keisuke Fukui\\Downloads\\tamatebako_reading_comprehension_40-49.md";

const TITLES: Record<string, string> = {
  "40": "Champagne",
  "41": "Baltic Amber",
  "42": "Bhutanese Deh-sho Paper",
  "43": "Persian Carpets",
  "44": "New Orleans Jazz",
  "45": "Rooibos Tea",
  "46": "Philippine Abaca",
  "47": "Ceylon Tea",
  "48": "Kente Cloth",
  "49": "Sacher Torte",
};

const LETTERS = ["A", "B", "C", "D", "E"] as const;

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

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

  const parts = raw.split(/\n## 問題(\d+)\n/);
  const blocks: { num: string; text: string }[] = [];
  for (let i = 1; i < parts.length; i += 2) {
    let text = parts[i + 1];
    const summaryIdx = text.indexOf("\n## まとめ");
    if (summaryIdx !== -1) text = text.slice(0, summaryIdx);
    blocks.push({ num: parts[i], text });
  }

  console.log(`Found ${blocks.length} passage blocks.`);

  const allQuestions: Question[] = [];
  let nextGroupId = 14110;

  for (const block of blocks) {
    const { num, text } = block;
    const title = TITLES[num];
    if (!title) throw new Error(`No title mapped for 問題${num}`);

    const passageMatch = text.match(
      /\*\*Read the passage and answer the questions\.\*\*\n\n([\s\S]+?)\n\nExcerpt adapted from/
    );
    if (!passageMatch) throw new Error(`問題${num}: passage not found`);
    const passage = passageMatch[1].trim();

    const [beforeAnswers, afterAnswers] = text.split("### 解答・解説");
    if (!afterAnswers) throw new Error(`問題${num}: 解答・解説 section not found`);

    const qRe = /\*\*Q(\d): (.+?)\*\*\n\n選択肢\n((?:- [A-E]: .+\n?)+)/g;
    const questions: { qnum: string; qtext: string; options: string[] }[] = [];
    let qm: RegExpExecArray | null;
    while ((qm = qRe.exec(beforeAnswers))) {
      const [, qnum, qtext, optsBlock] = qm;
      const opts = optsBlock
        .trim()
        .split("\n")
        .map((line) => {
          const m = line.match(/^- ([A-E]): (.+)$/);
          if (!m) throw new Error(`問題${num} Q${qnum}: bad option line "${line}"`);
          return m[2].trim();
        });
      if (opts.length !== 5) throw new Error(`問題${num} Q${qnum}: expected 5 options, got ${opts.length}`);
      questions.push({ qnum, qtext: qtext.trim(), options: opts });
    }
    if (questions.length !== 3) throw new Error(`問題${num}: expected 3 questions, got ${questions.length}`);

    const aRe = /\*\*Q(\d) 正解: ([A-E])\*\*\n(.+?)\n/g;
    const answers: Record<string, { letter: string; explanation: string }> = {};
    let am: RegExpExecArray | null;
    while ((am = aRe.exec(afterAnswers))) {
      const [, qnum, letter, explanation] = am;
      answers[qnum] = { letter, explanation: explanation.trim() };
    }
    if (Object.keys(answers).length !== 3) {
      throw new Error(`問題${num}: expected 3 answers, got ${Object.keys(answers).length}`);
    }

    const groupId = nextGroupId++;

    for (const q of questions) {
      const ans = answers[q.qnum];
      if (!ans) throw new Error(`問題${num} Q${q.qnum}: no matching answer`);
      const origCorrectIdx = LETTERS.indexOf(ans.letter as (typeof LETTERS)[number]);
      if (origCorrectIdx === -1) throw new Error(`問題${num} Q${q.qnum}: bad letter ${ans.letter}`);

      const tagged = q.options.map((text, idx) => ({ text, isCorrect: idx === origCorrectIdx }));
      const shuffled = shuffle(tagged);
      const newCorrectIdx = shuffled.findIndex((o) => o.isCorrect);
      if (newCorrectIdx === -1) throw new Error(`問題${num} Q${q.qnum}: shuffle lost correct answer`);

      const uniqueTexts = new Set(shuffled.map((o) => o.text));
      if (uniqueTexts.size !== shuffled.length) {
        throw new Error(`問題${num} Q${q.qnum}: duplicate option text after shuffle`);
      }

      allQuestions.push({
        category: "tamatebako_english",
        subCategory: "長文読解（IMAGES形式）",
        title,
        questionText: `${passage}\n\n【設問】\n${q.qtext}`,
        options: shuffled.map((o) => o.text),
        correctAnswer: newCorrectIdx,
        explanation: [ans.explanation],
        difficulty: 3,
        status: "published",
        originalityNote: "一般的な文化・歴史知識をもとにしたオリジナルの文章（特定の記事・書籍からの引用なし）。",
        passageGroupId: groupId,
      });
    }
  }

  console.log(`Built ${allQuestions.length} questions across ${nextGroupId - 14110} passage groups.`);
  writeFileSync(
    new URL("./seed_tamatebako_english_40_49.json", import.meta.url),
    JSON.stringify({ questions: allQuestions }, null, 2)
  );
  console.log("Wrote scripts/seed_tamatebako_english_40_49.json");
}

main();
