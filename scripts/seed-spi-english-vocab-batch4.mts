// SPI「英語」に、SPI_追加問題集_空欄補充17_同義語17_反意語17.md（ユーザー提供、Downloads配下）を
// 投入するパーサースクリプト。
// → category: english
//   空欄補充17問  → sub_category: 空欄補充
//   同意語17問・反意語17問 → いずれも sub_category: 語意（同意語・反意語）
//     （src/data/practiceUnits.ts の english_vocab ユニットが同意語・反意語をこの1つの
//     sub_categoryに統合する設計のため、それに合わせる）
//
// 空欄補充セクションは「解答・解説（空欄補充）」の一覧（例: 1.A（be famous for：〜で有名である））
// から正解と解説をまとめて取得できるが、同意語・反意語セクションは正解の記号のみ（例: 1.A）で
// 日本語訳が無いため、対象語・正解語の和訳は本スクリプト内のGLOSSマップで補い、既存DBの
// 語意問題と同じ文体（「XXXとYYYはほぼ同じ意味です。」「XXXの反対はYYYです。」）で解説を組み立てる。
//
// 管理者用問題追加API（POST /api/admin/questions）に送るJSONペイロードを生成するだけに留める。
// 実行: node scripts/seed-spi-english-vocab-batch4.mts
// → scripts/seed_spi_english_vocab_batch4.json を生成（コミットしない）。

import { readFileSync, writeFileSync } from "node:fs";

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const SRC = "C:\\Users\\Keisuke Fukui\\Downloads\\SPI_追加問題集_空欄補充17_同義語17_反意語17.md";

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

const SYNONYM_GLOSS: Record<string, string> = {
  clarify: "明確にする",
  explain: "説明する",
  neglect: "放置する",
  ignore: "無視する",
  hinder: "妨げる",
  obstruct: "妨害する",
  resolve: "解決する",
  settle: "解決する",
  urge: "強く勧める",
  encourage: "勧める",
  dispute: "異議を唱える",
  argue: "主張する",
  modify: "修正する",
  alter: "変更する",
  sustain: "維持する",
  maintain: "維持する",
  exceed: "超える",
  surpass: "上回る",
  anticipate: "予期する",
  expect: "予期する",
  allocate: "割り当てる",
  distribute: "分配する",
  evaluate: "評価する",
  assess: "評価する",
  restrain: "抑制する",
  restrict: "制限する",
  reimburse: "払い戻す",
  compensate: "補償する",
  fascinate: "魅了する",
  captivate: "魅了する",
  undermine: "弱体化させる",
  weaken: "弱める",
  reinforce: "強化する",
  strengthen: "強化する",
};

const ANTONYM_GLOSS: Record<string, string> = {
  cheerful: "陽気な",
  gloomy: "陰気な",
  brave: "勇敢な",
  cowardly: "臆病な",
  ancient: "古代の",
  modern: "現代の",
  wealthy: "裕福な",
  poor: "貧しい",
  simple: "単純な",
  complex: "複雑な",
  formal: "正式な",
  informal: "非公式な",
  active: "活発な",
  passive: "受動的な",
  positive: "肯定的な",
  negative: "否定的な",
  public: "公共の",
  private: "私的な",
  strict: "厳しい",
  lenient: "寛大な",
  expensive: "高価な",
  cheap: "安価な",
  innocent: "無実の",
  guilty: "有罪の",
  calm: "穏やかな",
  agitated: "動揺した",
  humble: "謙虚な",
  arrogant: "傲慢な",
  loyal: "忠実な",
  disloyal: "不誠実な",
  transparent: "透明な",
  opaque: "不透明な",
  deliberate: "意図的な",
  accidental: "偶発的な",
};

function letterToIndex(letter: string): number {
  return letter.charCodeAt(0) - "A".charCodeAt(0);
}

function buildShuffled(options: string[], correctIdx: number): { options: string[]; correctAnswer: number } {
  const tagged = options.map((text, idx) => ({ text, isCorrect: idx === correctIdx }));
  const shuffled = shuffle(tagged);
  return { options: shuffled.map((o) => o.text), correctAnswer: shuffled.findIndex((o) => o.isCorrect) };
}

function parseFillBlank(raw: string): Question[] {
  const sectionMatch = raw.match(/# 【空欄補充問題】17問([\s\S]+?)## 解答・解説（空欄補充）\n([\s\S]+?)\n\n---/);
  if (!sectionMatch) throw new Error("空欄補充セクションが見つかりません");
  const [, body, answerBlock] = sectionMatch;

  const answerRe = /(\d+)\.([A-E])（(.+?)：(.+?)）/g;
  const answers = new Map<string, { letter: string; phrase: string; meaning: string }>();
  for (const m of answerBlock.matchAll(answerRe)) {
    const [, num, letter, phrase, meaning] = m;
    answers.set(num, { letter, phrase, meaning });
  }
  if (answers.size !== 17) throw new Error(`空欄補充: 解答が17件見つかりませんでした（${answers.size}件）`);

  const qRe =
    /\*\*問(\d+)\*\*\n(.+)\n(.+（　　　）.+)\n- A：(.+)\n- B：(.+)\n- C：(.+)\n- D：(.+)\n- E：(.+)/g;
  const questions: Question[] = [];
  for (const m of body.matchAll(qRe)) {
    const [, num, jaSentence, enSentence, a, b, c, d, e] = m;
    const ans = answers.get(num);
    if (!ans) throw new Error(`空欄補充 問${num}: 対応する解答が見つかりません`);
    const correctIdx = letterToIndex(ans.letter);
    const options = [a, b, c, d, e];
    const { options: shuffled, correctAnswer } = buildShuffled(options, correctIdx);
    questions.push({
      category: "english",
      subCategory: "空欄補充",
      title: null,
      questionText: `${jaSentence.trim()}\n${enSentence.trim()}`,
      options: shuffled,
      correctAnswer,
      explanation: [`「${ans.phrase}」で「${ans.meaning}」という意味です。`],
      difficulty: 3,
      status: "published",
      originalityNote: "ユーザー提供のオリジナル問題（前置詞・熟語の空欄補充）。市販教材・書籍からの引用なし。",
    });
  }
  if (questions.length !== 17) throw new Error(`空欄補充: 問題が17件見つかりませんでした（${questions.length}件）`);
  return questions;
}

function parseVocabPair(
  raw: string,
  sectionHeader: string,
  answerHeader: string,
  gloss: Record<string, string>,
  buildQuestionText: (word: string) => string,
  buildExplanation: (word: string, correctWord: string) => string,
  expectedCount: number
): Question[] {
  const sectionRe = new RegExp(
    `${sectionHeader}([\\s\\S]+?)${answerHeader}\\n(.+)\\n(?:\\n---|\\s*$)`
  );
  const sectionMatch = raw.match(sectionRe);
  if (!sectionMatch) throw new Error(`${sectionHeader} セクションが見つかりません`);
  const [, body, answerLine] = sectionMatch;

  const answerRe = /(\d+)\.([A-E])/g;
  const answers = new Map<string, string>();
  for (const m of answerLine.matchAll(answerRe)) {
    answers.set(m[1], m[2]);
  }
  if (answers.size !== expectedCount) {
    throw new Error(`${sectionHeader}: 解答が${expectedCount}件見つかりませんでした（${answers.size}件）`);
  }

  const qRe = /\*\*問(\d+)「(.+?)」\*\*\n- A：(.+)\n- B：(.+)\n- C：(.+)\n- D：(.+)\n- E：(.+)/g;
  const questions: Question[] = [];
  for (const m of body.matchAll(qRe)) {
    const [, num, word, a, b, c, d, e] = m;
    const letter = answers.get(num);
    if (!letter) throw new Error(`${sectionHeader} 問${num}: 対応する解答が見つかりません`);
    const correctIdx = letterToIndex(letter);
    const options = [a, b, c, d, e];
    const correctWord = options[correctIdx];
    if (!(word in gloss)) throw new Error(`GLOSSに「${word}」の和訳がありません`);
    if (!(correctWord in gloss)) throw new Error(`GLOSSに「${correctWord}」の和訳がありません`);

    const { options: shuffled, correctAnswer } = buildShuffled(options, correctIdx);
    questions.push({
      category: "english",
      subCategory: "語意（同意語・反意語）",
      title: null,
      questionText: buildQuestionText(word),
      options: shuffled,
      correctAnswer,
      explanation: [buildExplanation(word, correctWord)],
      difficulty: 3,
      status: "published",
      originalityNote: "ユーザー提供のオリジナル問題（同意語・反意語）。市販教材・書籍からの引用なし。",
    });
  }
  if (questions.length !== expectedCount) {
    throw new Error(`${sectionHeader}: 問題が${expectedCount}件見つかりませんでした（${questions.length}件）`);
  }
  return questions;
}

function main() {
  const raw = readFileSync(SRC, "utf-8");

  const fillBlank = parseFillBlank(raw);
  console.log(`空欄補充: ${fillBlank.length}問`);

  const synonyms = parseVocabPair(
    raw,
    "# 【同意語問題】17問",
    "## 解答（同意語）",
    SYNONYM_GLOSS,
    (word) => `「${word}」と最も近い意味を持つ語を選びなさい。`,
    (word, correctWord) =>
      `${word}（${SYNONYM_GLOSS[word]}）と${correctWord}（${SYNONYM_GLOSS[correctWord]}）はほぼ同じ意味です。`,
    17
  );
  console.log(`同意語: ${synonyms.length}問`);

  const antonyms = parseVocabPair(
    raw,
    "# 【反意語問題】17問",
    "## 解答（反意語）",
    ANTONYM_GLOSS,
    (word) => `「${word}」と反対の意味を持つ語を選びなさい。`,
    (word, correctWord) =>
      `${word}（${ANTONYM_GLOSS[word]}）の反対は${correctWord}（${ANTONYM_GLOSS[correctWord]}）です。`,
    17
  );
  console.log(`反意語: ${antonyms.length}問`);

  const questions = [...fillBlank, ...synonyms, ...antonyms];
  console.log(`合計: ${questions.length}問`);

  writeFileSync(
    new URL("./seed_spi_english_vocab_batch4.json", import.meta.url),
    JSON.stringify({ questions }, null, 2)
  );
  console.log("Wrote scripts/seed_spi_english_vocab_batch4.json");
}

main();
