// TG-WEB従来型「暗号」に、tgweb_angou.html（新規20問、既存DBの20問とは別内容）を投入する
// パーサースクリプト。
//
// 形式: <div class="qtext">に<br>で区切られた本文（一部は末尾に候補語リストを含む）、
// <div class="choices">にA〜Eの選択肢（多くの問題）または空（問題14・15は5つの候補語から選ぶ
// 単語当て形式）、<div class="ans">の先頭に「正解：X<br>」、末尾に「…正解はXである。」
// （問題14・15のみ「…正解は「word」である。」）という定型が必ず1回ずつ（計2回）現れる。
//
// 選択肢をシャッフルし、正解ラベルの2箇所（先頭「正解：X<br>」・末尾「正解はXである。」）を
// 新ラベルに置換する。単語当て形式（問題14・15）は選択肢が記号ではなく単語そのものなので、
// シャッフルしても解説文の書き換えは不要（内容が変わらないため）。
//
// titleは既存DBの慣例（問題ごとに固有の説明的な題名）に合わせ、TITLESマップで個別指定する。
//
// 実行: node scripts/seed-tgweb-angou-file.mts
// → scripts/seed_tgweb_angou_file.json を生成（コミットしない）。

import { readFileSync, writeFileSync } from "node:fs";

const SRC = "C:\\Users\\Keisuke Fukui\\Downloads\\tgweb_angou.html";

const LETTERS5 = ["A", "B", "C", "D", "E"] as const;

const TITLES: Record<string, string> = {
  "1": "アルファベットの一定シフト（3文字ずらし）",
  "2": "アルファベットの位置ごとの異なるシフト",
  "3": "アルファベットの一定シフト（7文字ずらし）",
  "4": "アルファベットの交互シフト（2文字・1文字）",
  "5": "アルファベットの逆順対応（ミラー変換）",
  "6": "かな単語の母音の数値化",
  "7": "かな単語の母音の数値化（応用）",
  "8": "母音の逆順対応（お→あ）",
  "9": "母音の数値化と濁音の扱い",
  "10": "アルファベット位置の4進数変換（3桁）",
  "11": "アルファベット位置の5進数変換",
  "12": "アルファベット位置の2進数変換（5桁）",
  "13": "アルファベット位置の2乗と下2桁",
  "14": "五十音の母音・行番号（単語当て）",
  "15": "五十音の母音・行番号（単語当て・応用）",
  "16": "五十音の母音・行番号（標準順）",
  "17": "五十音の母音・行番号（逆順パターン）",
  "18": "アルファベット位置に応じた可変シフト",
  "19": "文字のペア入れ替え",
  "20": "アルファベット位置の2倍変換（mod26）",
};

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
  title: string;
  questionText: string;
  options: string[];
  correctAnswer: number;
  explanation: string[];
  difficulty: number;
  status: string;
  originalityNote: string;
};

function main() {
  const raw = readFileSync(SRC, "utf-8");
  const parts = raw.split(/<!-- Q(\d+) -->\n/);
  const blocks: { num: string; text: string }[] = [];
  for (let i = 1; i < parts.length; i += 2) blocks.push({ num: parts[i], text: parts[i + 1] });
  console.log(`Found ${blocks.length} blocks.`);

  const questions: Question[] = [];
  const dist: Record<number, number> = {};

  for (const block of blocks) {
    const num = block.num;
    const title = TITLES[num];
    if (!title) throw new Error(`問題${num}: no title mapping`);

    const qtextMatch = block.text.match(/<div class="qtext">([\s\S]+?)<\/div>\n<div class="choices">/);
    if (!qtextMatch) throw new Error(`問題${num}: qtext not found`);
    let qtextRaw = qtextMatch[1];

    const choicesMatch = block.text.match(/<div class="choices">([\s\S]*?)<\/div>\n<details>/);
    if (!choicesMatch) throw new Error(`問題${num}: choices div not found`);
    const choicesRaw = choicesMatch[1].trim();

    const ansMatch = block.text.match(/<div class="ans">\n([\s\S]+?)\n<\/div>\n<\/details>/);
    if (!ansMatch) throw new Error(`問題${num}: ans not found`);
    const ansRaw = ansMatch[1];

    let questionText: string;
    let options: string[];
    let correctAnswer: number;
    let explanation: string[];

    if (choicesRaw === "") {
      // 単語当て形式（問題14・15）: qtextの最後の<br>以降が候補語リスト
      const lastBrIdx = qtextRaw.lastIndexOf("<br>\n");
      if (lastBrIdx === -1) throw new Error(`問題${num}: candidate word list not found in qtext`);
      const stem = qtextRaw.slice(0, lastBrIdx);
      const candidateLine = qtextRaw.slice(lastBrIdx + "<br>\n".length);
      const candidates = candidateLine.split("、").map((s) => stripTags(s).trim()).filter(Boolean);
      if (candidates.length < 2) throw new Error(`問題${num}: expected candidate words, got ${candidates.length}`);

      questionText = stripTags(stem.replace(/<br>\n/g, "\n\n")).trim();

      const correctWordMatch = ansRaw.match(/^正解：(.+?)<br>/);
      if (!correctWordMatch) throw new Error(`問題${num}: leading 正解：word not found`);
      const correctWord = correctWordMatch[1].trim();
      if (!candidates.includes(correctWord)) {
        throw new Error(`問題${num}: correct word "${correctWord}" not in candidates [${candidates.join(", ")}]`);
      }

      const tagged = candidates.map((text) => ({ text, isCorrect: text === correctWord }));
      const uniqueTexts = new Set(tagged.map((t) => t.text));
      if (uniqueTexts.size !== tagged.length) throw new Error(`問題${num}: duplicate candidate word`);
      const shuffled = shuffle(tagged);
      correctAnswer = shuffled.findIndex((o) => o.isCorrect);
      options = shuffled.map((o) => o.text);
      // 単語そのものが選択肢なので、シャッフルしても解説文の書き換えは不要。
      // 先頭の「正解：word<br>」はcorrectAnswerと重複するため解説には含めない。
      const ansBody = ansRaw.replace(/^正解：.+?<br>\n/, "");
      explanation = ansBody
        .split(/<br>|\n{2,}/)
        .map((line) => stripTags(line).trim())
        .filter(Boolean);
    } else {
      questionText = stripTags(qtextRaw.replace(/<br>\n/g, "\n\n")).trim();

      const rawOptions = choicesRaw.split("　").map((chunk) => {
        const m = chunk.match(/^([A-E])：(.+)$/);
        if (!m) throw new Error(`問題${num}: bad option chunk "${chunk}"`);
        return { letter: m[1], text: m[2].trim() };
      });
      if (rawOptions.length !== 5) throw new Error(`問題${num}: expected 5 options, got ${rawOptions.length}`);

      const correctLetterMatch = ansRaw.match(/^正解：([A-E])<br>/);
      if (!correctLetterMatch) throw new Error(`問題${num}: leading 正解：letter not found`);
      const correctLetter = correctLetterMatch[1];
      const correctOldIdx = LETTERS5.indexOf(correctLetter as (typeof LETTERS5)[number]);
      if (rawOptions[correctOldIdx].letter !== correctLetter) {
        throw new Error(`問題${num}: option order mismatch`);
      }
      const correctText = rawOptions[correctOldIdx].text;

      const tagged = rawOptions.map((o) => ({ text: o.text, isCorrect: o.text === correctText }));
      const uniqueTexts = new Set(tagged.map((t) => t.text));
      if (uniqueTexts.size !== tagged.length) throw new Error(`問題${num}: duplicate option text`);
      const shuffled = shuffle(tagged);
      correctAnswer = shuffled.findIndex((o) => o.isCorrect);
      options = shuffled.map((o) => o.text);

      const newLetter = LETTERS5[correctAnswer];
      const trailingRe = new RegExp(`正解は${correctLetter}である。`);
      if (!trailingRe.test(ansRaw)) {
        throw new Error(`問題${num}: trailing 正解は${correctLetter}である。 pattern not found`);
      }
      // 先頭の「正解：X<br>」はcorrectAnswerと重複するため解説には含めない。
      let newAnsRaw = ansRaw.replace(`正解：${correctLetter}<br>\n`, "");
      newAnsRaw = newAnsRaw.replace(trailingRe, `正解は${newLetter}である。`);

      explanation = newAnsRaw
        .split(/<br>|\n{2,}/)
        .map((line) => stripTags(line).trim())
        .filter(Boolean);
    }

    dist[correctAnswer] = (dist[correctAnswer] ?? 0) + 1;

    questions.push({
      category: "tgweb_traditional_math",
      subCategory: "暗号",
      title,
      questionText,
      options,
      correctAnswer,
      explanation,
      difficulty: 3,
      status: "published",
      originalityNote: "オリジナルで書き下ろした暗号問題（既存記事等からの引用なし）。",
    });
  }

  console.log(`Built ${questions.length} questions.`);
  console.log("correct_answer distribution:", dist);

  writeFileSync(new URL("./seed_tgweb_angou_file.json", import.meta.url), JSON.stringify({ questions }, null, 2));
  console.log("Wrote scripts/seed_tgweb_angou_file.json");
}

main();
