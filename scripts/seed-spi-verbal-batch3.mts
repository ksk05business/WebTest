// SPI言語「二語の関係」「熟語の成り立ち」「語句の用法」に追加問題を投入するためのパーサースクリプト。
// ソース:
//   C:\Users\Keisuke Fukui\Downloads\spi_nigo_kankei_zoku_28mon.md    （二語の関係、28問、4択A〜D）
//   C:\Users\Keisuke Fukui\Downloads\spi_jukugo_zoku_25mon.md         （熟語の成り立ち、25問、固定5択A〜E）
//   C:\Users\Keisuke Fukui\Downloads\spi_gohou_bunpou_zoku_25mon.md   （語句の用法、25問、5択A〜E）
//
// いずれも元データは正解の記号に強い偏りがある（二語の関係は前半15問がD、後半13問中10問がC。
// 熟語の成り立ちはA〜E完全に5問ずつ連続。語句の用法もBが突出）ため、選択肢をシャッフルして投入する。
//
// 解説文の記号参照の扱いは、既存DBの実データの流儀にそれぞれ合わせた:
// - 二語の関係: 既存データは「A、B、Cはいずれも～」のような記号列挙ではなく「他はいずれも～」という
//   記号非依存の言い回しを使っている。ソース側は前半15問だけ「A、B、Cはいずれも」のように記号を
//   列挙しているため、この部分を「他はいずれも」に置き換えることで記号依存を解消し、シャッフルの
//   影響を受けない解説にする（残り13問はもともと記号参照が無く無変更）。
// - 熟語の成り立ち: 解説は記号を一切参照しないため無変換。
// - 語句の用法: 既存データは選択肢ごとにA./B./C.…という記号付き内訳をそのまま解説に残す流儀のため、
//   シャッフル後の新しい記号へ行単位で厳密に付け替える（rewriteUsageExplanation）。
//
// 実行: node scripts/seed-spi-verbal-batch3.mts
// → scripts/seed_spi_nigo_kankei_28.json / seed_spi_jukugo_25.json / seed_spi_gohou_bunpou_25.json
// を生成（コミットしない）。

import { readFileSync, writeFileSync } from "node:fs";

const LETTERS4 = ["A", "B", "C", "D"] as const;
const LETTERS5 = ["A", "B", "C", "D", "E"] as const;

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
  questionText: string;
  options: string[];
  correctAnswer: number;
  explanation: string[];
  difficulty: number;
  status: string;
  originalityNote: string;
};

function splitLetterOptions(line: string, letters: readonly string[]): { letter: string; text: string }[] {
  const raw = line.split(/ (?=[A-E]: )/).map((s) => s.trim()).filter(Boolean);
  if (raw.length !== letters.length) {
    throw new Error(`expected ${letters.length} options, got ${raw.length}: ${line}`);
  }
  return raw.map((opt) => {
    const m = opt.match(/^([A-E]):\s*(.+)$/);
    if (!m) throw new Error(`bad option "${opt}"`);
    return { letter: m[1], text: m[2] };
  });
}

// ================= 二語の関係 (28問) =================
function buildNigoKankei(): Question[] {
  const SRC = "C:\\Users\\Keisuke Fukui\\Downloads\\spi_nigo_kankei_zoku_28mon.md";
  const raw = readFileSync(SRC, "utf-8");
  const parts = raw.split(/\n## 第(\d+)問\n/);
  const blocks: { num: string; text: string }[] = [];
  for (let i = 1; i < parts.length; i += 2) blocks.push({ num: parts[i], text: parts[i + 1] });
  console.log(`二語の関係: ${blocks.length} blocks`);

  const blockRe =
    /^([\s\S]+?)\n\n\*\*選択肢\*\*\n(A:.+)\n\n解答・解説を見る\n\*\*正解：([A-D])\*\*\n([\s\S]+?)\n\n---/;

  const questions: Question[] = [];
  const dist: Record<number, number> = {};
  for (const block of blocks) {
    const m = (block.text + "\n\n---").match(blockRe);
    if (!m) throw new Error(`第${block.num}問 (二語の関係): block did not match`);
    const [, wordPair, optionsLine, correctLetter, explanationRaw] = m;

    const options = splitLetterOptions(optionsLine, LETTERS4);
    const correctOldIdx = LETTERS4.indexOf(correctLetter as (typeof LETTERS4)[number]);
    if (options[correctOldIdx].letter !== correctLetter) {
      throw new Error(`第${block.num}問: option order mismatch`);
    }
    const correctText = options[correctOldIdx].text;

    const tagged = options.map((o) => ({ text: o.text, isCorrect: o.text === correctText }));
    const uniqueTexts = new Set(tagged.map((t) => t.text));
    if (uniqueTexts.size !== tagged.length) throw new Error(`第${block.num}問: duplicate option text`);
    const shuffled = shuffle(tagged);
    const newCorrectIdx = shuffled.findIndex((o) => o.isCorrect);

    // 「A、B、Cはいずれも～」という記号列挙を記号非依存の「他はいずれも～」に置き換える
    // （既存DBの実データの言い回しに合わせる。記号列挙が無い explanation は無変換のまま）。
    const explanation = explanationRaw.trim().replace(/[A-D](?:、[A-D]){1,3}はいずれも/g, "他はいずれも");

    dist[newCorrectIdx] = (dist[newCorrectIdx] ?? 0) + 1;

    questions.push({
      category: "verbal",
      subCategory: "二語の関係",
      questionText: `次の二語の関係を考え、同じ関係になる○○に当てはまる語を選びなさい。\n\n${wordPair.trim()}`,
      options: shuffled.map((o) => o.text),
      correctAnswer: newCorrectIdx,
      explanation: [explanation],
      difficulty: 2,
      status: "published",
      originalityNote: "オリジナルで作成した二語の関係問題（既存の書籍・問題集からの引用なし）。",
    });
  }
  console.log("二語の関係 correct_answer distribution:", dist);
  return questions;
}

// ================= 熟語の成り立ち (25問) =================
function buildJukugo(): Question[] {
  const SRC = "C:\\Users\\Keisuke Fukui\\Downloads\\spi_jukugo_zoku_25mon.md";
  const raw = readFileSync(SRC, "utf-8");

  const fixedOptions: Record<string, string> = {};
  for (const m of raw.matchAll(/^([A-E])　(.+)$/gm)) {
    if (m.index !== undefined && m.index < raw.indexOf("---")) {
      fixedOptions[m[1]] = m[2].trim();
    }
  }
  if (Object.keys(fixedOptions).length !== 5) {
    throw new Error(`熟語の成り立ち: expected 5 fixed options, got ${Object.keys(fixedOptions).length}`);
  }
  console.log("熟語の成り立ち fixed options:", fixedOptions);

  const parts = raw.split(/\n## 第(\d+)問\u3000(.+)\n/);
  const blocks: { num: string; word: string; text: string }[] = [];
  for (let i = 1; i < parts.length; i += 3) blocks.push({ num: parts[i], word: parts[i + 1], text: parts[i + 2] });
  console.log(`熟語の成り立ち: ${blocks.length} blocks`);

  const blockRe = /^解答・解説を見る\n\*\*正解：([A-E])\*\*\n([\s\S]+?)\n\n---/;

  const questions: Question[] = [];
  const dist: Record<number, number> = {};
  for (const block of blocks) {
    const m = (block.text + "\n\n---").match(blockRe);
    if (!m) throw new Error(`第${block.num}問（${block.word}）(熟語の成り立ち): block did not match`);
    const [, correctLetter, explanationRaw] = m;

    const correctText = fixedOptions[correctLetter];
    if (!correctText) throw new Error(`第${block.num}問: bad correct letter "${correctLetter}"`);

    const tagged = LETTERS5.map((l) => ({ text: fixedOptions[l], isCorrect: l === correctLetter }));
    const shuffled = shuffle(tagged);
    const newCorrectIdx = shuffled.findIndex((o) => o.isCorrect);

    dist[newCorrectIdx] = (dist[newCorrectIdx] ?? 0) + 1;

    questions.push({
      category: "verbal",
      subCategory: "熟語の成り立ち",
      questionText: `次の熟語の成り立ちとして最も適切なものを選びなさい。\n\n${block.word.trim()}`,
      options: shuffled.map((o) => o.text),
      correctAnswer: newCorrectIdx,
      explanation: [explanationRaw.trim()],
      difficulty: 2,
      status: "published",
      originalityNote: "オリジナルで作成した熟語の成り立ち問題（既存の書籍・問題集からの引用なし）。",
    });
  }
  console.log("熟語の成り立ち correct_answer distribution:", dist);
  return questions;
}

// ================= 語句の用法 (25問) =================
function rewriteUsageExplanation(explanation: string, oldToNew: Record<string, string>): string {
  const lines = explanation.split("\n");
  const introLines: string[] = [];
  const entries: { newLetters: string[]; desc: string }[] = [];
  for (const line of lines) {
    const m = line.match(/^([A-E](?:,\s*[A-E])*)\.\s*([\s\S]*)$/);
    if (m) {
      const oldLetters = m[1].split(",").map((s) => s.trim());
      const newLetters = oldLetters.map((l) => {
        const nl = oldToNew[l];
        if (!nl) throw new Error(`no mapping for letter "${l}"`);
        return nl;
      });
      newLetters.sort();
      entries.push({ newLetters, desc: m[2] });
    } else {
      introLines.push(line);
    }
  }
  if (entries.length === 0) throw new Error("no breakdown lines found");
  entries.sort((a, b) => a.newLetters[0].localeCompare(b.newLetters[0]));
  const breakdownLines = entries.map((e) => `${e.newLetters.join(", ")}. ${e.desc}`);
  return [...introLines, ...breakdownLines].join("\n");
}

function buildGohouBunpou(): Question[] {
  const SRC = "C:\\Users\\Keisuke Fukui\\Downloads\\spi_gohou_bunpou_zoku_25mon.md";
  const raw = readFileSync(SRC, "utf-8");
  const parts = raw.split(/\n## 第(\d+)問\n/);
  const blocks: { num: string; text: string }[] = [];
  for (let i = 1; i < parts.length; i += 2) blocks.push({ num: parts[i], text: parts[i + 1] });
  console.log(`語句の用法: ${blocks.length} blocks`);

  const blockRe =
    /^([\s\S]+?)\n\n\*\*選択肢\*\*\n(A:.+)\n\n解答・解説を見る\n\*\*正解：([A-E])\*\*\n([\s\S]+?)\n\n---/;

  const questions: Question[] = [];
  const dist: Record<number, number> = {};
  for (const block of blocks) {
    const m = (block.text + "\n\n---").match(blockRe);
    if (!m) throw new Error(`第${block.num}問 (語句の用法): block did not match`);
    const [, stemRaw, optionsLine, correctLetter, explanationRaw] = m;

    const options = splitLetterOptions(optionsLine, LETTERS5);
    const correctOldIdx = LETTERS5.indexOf(correctLetter as (typeof LETTERS5)[number]);
    if (options[correctOldIdx].letter !== correctLetter) {
      throw new Error(`第${block.num}問: option order mismatch`);
    }
    const correctText = options[correctOldIdx].text;

    const tagged = options.map((o) => ({ letter: o.letter, text: o.text, isCorrect: o.text === correctText }));
    const uniqueTexts = new Set(tagged.map((t) => t.text));
    if (uniqueTexts.size !== tagged.length) throw new Error(`第${block.num}問: duplicate option text`);
    const shuffled = shuffle(tagged);
    const newCorrectIdx = shuffled.findIndex((o) => o.isCorrect);

    const oldToNew: Record<string, string> = {};
    shuffled.forEach((o, newIdx) => {
      oldToNew[o.letter] = LETTERS5[newIdx];
    });

    const explanation = rewriteUsageExplanation(explanationRaw.trim(), oldToNew);

    const stemSentence = stemRaw.trim().replace(/\*\*(.+?)\*\*/, "【$1】");

    dist[newCorrectIdx] = (dist[newCorrectIdx] ?? 0) + 1;

    questions.push({
      category: "verbal",
      subCategory: "語句の用法",
      questionText: `問題文の太字の語と、文法的に同じ用法のものを選びなさい。\n\n${stemSentence}`,
      options: shuffled.map((o) => o.text),
      correctAnswer: newCorrectIdx,
      explanation: [explanation],
      difficulty: 3,
      status: "published",
      originalityNote: "オリジナルで作成した語句の用法問題（既存の書籍・問題集からの引用なし）。",
    });
  }
  console.log("語句の用法 correct_answer distribution:", dist);
  return questions;
}

function main() {
  const nigo = buildNigoKankei();
  const jukugo = buildJukugo();
  const gohou = buildGohouBunpou();

  writeFileSync(new URL("./seed_spi_nigo_kankei_28.json", import.meta.url), JSON.stringify({ questions: nigo }, null, 2));
  writeFileSync(new URL("./seed_spi_jukugo_25.json", import.meta.url), JSON.stringify({ questions: jukugo }, null, 2));
  writeFileSync(new URL("./seed_spi_gohou_bunpou_25.json", import.meta.url), JSON.stringify({ questions: gohou }, null, 2));

  console.log(`Wrote 二語の関係(${nigo.length}), 熟語の成り立ち(${jukugo.length}), 語句の用法(${gohou.length})`);
}

main();
