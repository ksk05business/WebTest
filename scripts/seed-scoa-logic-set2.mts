// SCOA「論理（推論・命題・ベン図・暗号・順序）」向け、ユーザー提供の追加問題（22問:
// 命題6・ベン図6・暗号5・順序5。元ファイル名は「28問」とあるが実際の見出し内訳・
// 問題数は22問だったため、実データに合わせて22問として処理する）を取り込むスクリプト。
// 元データ: C:\Users\Keisuke Fukui\Downloads\SCOA_logic_28.md
//
// 【重要】命題セクションのみ選択式（1〜5）だが、ベン図・暗号・順序の3セクションは記述式
// （答えを直接書く形式）で選択肢が存在しない。このアプリのquestionsテーブルは選択式
// （options 2〜5件＋correctAnswer）が前提のため、各セクションの性質に応じて実際の設問内容から
// 機械的に選択肢を生成する:
//   - ベン図: 正解の人数から近い値をずらした数値の誤答を生成（よくある集計ミスを模す）。
//   - 暗号: 設問中の変換例（例: CAT→FDW）からシフト量を実際に計算し、シフト量を±1したものや
//     方向を逆にしたものを誤変換として生成する（実際のアルゴリズムに基づく誤答）。
//   - 順序: 設問の冒頭に登場する参加者（A・B・C…）のうち正解でない人物を誤答選択肢として使う
//     （このタイプの順序問題の標準的な出題形式そのもの）。6人登場する問題は5択の上限に
//     合わせて4人だけを誤答候補として使う。
// 命題セクションは正解が全問「2」だったため、選択肢をシャッフルする
// （解説文に選択肢番号への言及は無いため、シャッフル後の解説文修正は不要）。
//
// 実行: node scripts/seed-scoa-logic-set2.mts
// → scripts/seed_scoa_logic_set2.json を生成（このjsonファイル自体はコミットしない）。

import { readFileSync, writeFileSync } from "node:fs";

const SRC_PATH = "C:\\Users\\Keisuke Fukui\\Downloads\\SCOA_logic_28.md";
const CATEGORY = "scoa_logic";
const SUB_CATEGORY = "論理（推論・命題・ベン図・暗号・順序）";

type ParsedQuestion = {
  number: string;
  section: string;
  questionText: string;
  body: string; // "<details>"より前の全文（選択肢抽出等に使う）
  answerRaw: string;
  explanation: string;
};

function parseSections(raw: string) {
  const sectionRe = /^## (.+)$/gm;
  return [...raw.matchAll(sectionRe)].map((m) => ({ index: m.index!, label: m[1].trim() }));
}

function parseBlocks(raw: string): ParsedQuestion[] {
  const sections = parseSections(raw);
  const headingRe = /^### (問\d+)$/gm;
  const matches = [...raw.matchAll(headingRe)];
  const results: ParsedQuestion[] = [];

  for (let i = 0; i < matches.length; i++) {
    const start = matches[i].index!;
    const end = i + 1 < matches.length ? matches[i + 1].index! : raw.length;
    const number = matches[i][1].trim();
    const blockBody = raw.slice(start, end);

    let section = sections[0];
    for (const s of sections) {
      if (s.index <= start) section = s;
      else break;
    }

    const detailsIndex = blockBody.indexOf("<details>");
    if (detailsIndex === -1) throw new Error(`<details> not found for ${number}`);
    const questionText = blockBody
      .slice(blockBody.indexOf("\n", blockBody.indexOf(number)) + 1, detailsIndex)
      .trim();

    const answerMatch = blockBody.match(/【解答】([^\n]+)/);
    if (!answerMatch) throw new Error(`answer not found for ${number}`);
    const answerRaw = answerMatch[1].trim();

    const explanationMatch = blockBody.match(/【解説】\n?([\s\S]*?)<\/details>/);
    if (!explanationMatch) throw new Error(`explanation not found for ${number}`);
    const explanation = explanationMatch[1].trim();

    results.push({ number, section: section.label, questionText, body: blockBody, answerRaw, explanation });
  }
  return results;
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// --- ① 命題: 既存の1〜5選択式をそのまま利用 ---
function optionsForProposition(q: ParsedQuestion): { correct: string; wrongs: string[] } {
  const detailsIndex = q.body.indexOf("<details>");
  const questionPart = q.body.slice(0, detailsIndex);
  const choiceMatches = [...questionPart.matchAll(/^(\d)\.\s+(.+)$/gm)];
  if (choiceMatches.length !== 5) {
    throw new Error(`expected 5 choices for ${q.number}, got ${choiceMatches.length}`);
  }
  const correctNum = Number(q.answerRaw.match(/^(\d)/)?.[1]);
  const correct = choiceMatches.find((m) => Number(m[1]) === correctNum);
  if (!correct) throw new Error(`could not match answer number for ${q.number}`);
  const wrongs = choiceMatches.filter((m) => Number(m[1]) !== correctNum).map((m) => m[2].trim());
  return { correct: correct[2].trim(), wrongs };
}

// --- ② ベン図: 数値の誤答を生成 ---
function optionsForVennDiagram(q: ParsedQuestion): { correct: string; wrongs: string[] } {
  const m = q.answerRaw.match(/^(\d+)(.*)$/);
  if (!m) throw new Error(`bad venn diagram answer: ${q.answerRaw}`);
  const n = Number(m[1]);
  const suffix = m[2]; // 「人」など
  const offsets = [5, -5, 10, -10, 15, -15, 8, -8];
  const candidates = offsets.map((o) => n + o).filter((v) => v > 0 && v !== n);
  const uniq = [...new Set(candidates)].slice(0, 4);
  return { correct: `${n}${suffix}`, wrongs: uniq.map((v) => `${v}${suffix}`) };
}

// --- ③ 暗号: 変換例からシフト量を求め、誤ったシフトを適用した誤答を生成 ---
const A_CODE = "A".charCodeAt(0);

function shiftChar(c: string, shift: number): string {
  const code = c.charCodeAt(0) - A_CODE;
  const shifted = ((code + shift) % 26 + 26) % 26;
  return String.fromCharCode(shifted + A_CODE);
}

function shiftWord(word: string, shift: number): string {
  return [...word].map((c) => shiftChar(c, shift)).join("");
}

function optionsForCipher(q: ParsedQuestion): { correct: string; wrongs: string[] } {
  const exampleMatch = q.questionText.match(/([A-Z]+)\s*→\s*([A-Z]+)/);
  if (!exampleMatch) throw new Error(`no example transform found for ${q.number}`);
  const [, origin, transformed] = exampleMatch;
  const shift = transformed.charCodeAt(0) - origin.charCodeAt(0);
  const normalizedShift = ((shift % 26) + 26) % 26;
  // 変換例の全文字で同じシフト量になっていることを検証（データの整合性チェック）。
  for (let i = 0; i < origin.length; i++) {
    if (shiftChar(origin[i], normalizedShift) !== transformed[i]) {
      throw new Error(`inconsistent shift in example for ${q.number}: ${origin}->${transformed}`);
    }
  }

  // 変換対象の単語（暗号化する側）を問題文から抽出する。
  const targetMatch = q.questionText.match(/この規則にしたがうと、([A-Z]+)\s*(?:は|を)/);
  const isDecode = q.questionText.includes("を表しているか");
  let targetWord: string;
  let correctWord: string;
  if (isDecode) {
    // 「THWはどの単語を表しているか」のように、答え側の文字列が問題文中に、正解(元の単語)がanswerRawにある。
    const decodeMatch = q.questionText.match(/([A-Z]+)\s*という文字列/);
    if (!decodeMatch) throw new Error(`no decode target found for ${q.number}`);
    targetWord = decodeMatch[1];
    correctWord = q.answerRaw.trim();
    // 復号: targetWordに逆シフトを掛けるとcorrectWordになるはず（検証）。
    if (shiftWord(targetWord, -normalizedShift) !== correctWord) {
      throw new Error(`decode mismatch for ${q.number}`);
    }
  } else {
    if (!targetMatch) throw new Error(`no target word found for ${q.number}`);
    targetWord = targetMatch[1];
    correctWord = q.answerRaw.trim();
    if (shiftWord(targetWord, normalizedShift) !== correctWord) {
      throw new Error(`encode mismatch for ${q.number}`);
    }
  }

  const wrongShiftAmounts = isDecode
    ? [-(normalizedShift + 1), -(normalizedShift - 1), normalizedShift, -(normalizedShift + 2)]
    : [normalizedShift + 1, normalizedShift - 1, -normalizedShift, normalizedShift + 2];
  const applyShift = isDecode
    ? (s: number) => shiftWord(targetWord, s)
    : (s: number) => shiftWord(targetWord, s);

  const wrongsRaw = wrongShiftAmounts.map((s) => applyShift(s));
  const seen = new Set([correctWord]);
  const wrongs: string[] = [];
  for (const w of wrongsRaw) {
    if (!seen.has(w)) {
      seen.add(w);
      wrongs.push(w);
    }
  }
  let extra = 3;
  while (wrongs.length < 4) {
    const w = applyShift(normalizedShift + extra);
    if (!seen.has(w)) {
      seen.add(w);
      wrongs.push(w);
    }
    extra++;
  }
  return { correct: correctWord, wrongs: wrongs.slice(0, 4) };
}

// --- ④ 順序: 問題文冒頭の参加者リストから誤答（不正解の人物）を生成 ---
function optionsForOrdering(q: ParsedQuestion): { correct: string; wrongs: string[] } {
  const listMatch = q.questionText.match(/^([A-Z](?:、[A-Z])+)の\d+人/);
  if (!listMatch) throw new Error(`no participant list found for ${q.number}`);
  const participants = listMatch[1].split("、");
  const correct = q.answerRaw.trim();
  if (!participants.includes(correct)) {
    throw new Error(`answer ${correct} not among participants for ${q.number}: ${participants.join(",")}`);
  }
  const others = shuffle(participants.filter((p) => p !== correct));
  const wrongs = others.slice(0, 4);
  return { correct, wrongs };
}

function main() {
  const raw = readFileSync(SRC_PATH, "utf8");
  const questions = parseBlocks(raw);
  console.log(`Parsed ${questions.length} questions.`);
  if (questions.length !== 22) {
    throw new Error(`Expected 22 questions, got ${questions.length}`);
  }

  const payload = questions.map((q) => {
    let result: { correct: string; wrongs: string[] };
    let difficulty = 4;
    if (q.section.includes("命題")) {
      result = optionsForProposition(q);
      difficulty = 3;
    } else if (q.section.includes("ベン図")) {
      result = optionsForVennDiagram(q);
    } else if (q.section.includes("暗号")) {
      result = optionsForCipher(q);
    } else if (q.section.includes("順序")) {
      result = optionsForOrdering(q);
    } else {
      throw new Error(`unknown section for ${q.number}: ${q.section}`);
    }

    const allOptions = [{ text: result.correct, isCorrect: true }, ...result.wrongs.map((w) => ({ text: w, isCorrect: false }))];
    const uniqueTexts = new Set(allOptions.map((o) => o.text));
    if (uniqueTexts.size !== allOptions.length) {
      throw new Error(`duplicate options generated for ${q.number}: ${JSON.stringify(allOptions)}`);
    }
    const shuffled = shuffle(allOptions);
    const correctAnswer = shuffled.findIndex((o) => o.isCorrect);

    return {
      category: CATEGORY,
      subCategory: SUB_CATEGORY,
      title: null,
      questionText: q.questionText,
      options: shuffled.map((o) => o.text),
      correctAnswer,
      explanation: [q.explanation],
      difficulty,
      status: "published",
      originalityNote: `ユーザー提供のオリジナル問題（SCOA論理分野: ${q.section}）`,
    };
  });

  writeFileSync(new URL("./seed_scoa_logic_set2.json", import.meta.url), JSON.stringify({ questions: payload }));
  console.log(`Generated payload for ${payload.length} questions.`);
  const bySection: Record<string, number> = {};
  questions.forEach((q) => (bySection[q.section] = (bySection[q.section] ?? 0) + 1));
  console.log("By section:", bySection);
}

main();
