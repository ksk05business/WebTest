// GAB「計数理解/資料の読み取り」向け、ユーザー提供のグラフ読み取り問題（追加27題）を取り込むスクリプト。
// 元データ: C:\Users\Keisuke Fukui\Downloads\GAB_graph_questions_set3_27.html
// 元データは正解が選択肢Cに大きく偏っていたため、出題時の偏りを避けるためスクリプト側で選択肢をシャッフルする。
// 画像を含むためSQL文がD1の上限を超える可能性があり、既存の投入例（seed-tamatebako-graphics-part2.mts）に
// ならい、管理者用問題追加API（POST /api/admin/questions）に送るJSONペイロードを生成するだけに留める。
//
// 実行: node scripts/seed-gab-quantitative-graph-set3.mts
// → scripts/seed_gab_quantitative_graph_set3.json を生成（このjsonファイル自体はコミットしない）。

import { readFileSync, writeFileSync } from "node:fs";

const SRC_PATH = "C:\\Users\\Keisuke Fukui\\Downloads\\GAB_graph_questions_set3_27.html";
const CATEGORY = "gab_quantitative";
const SUB_CATEGORY = "資料の読み取り";
const ORIGINALITY_NOTE = "ユーザー提供のオリジナル問題（GAB: 計数理解/資料の読み取り、グラフ読み取り）";

type ParsedQuestion = {
  number: string;
  title: string;
  questionText: string;
  imageDataUri: string;
  choices: { letter: string; text: string; correct: boolean }[];
  explanation: string;
};

function main() {
  const raw = readFileSync(SRC_PATH, "utf8");

  // セクション見出し（例: "棒グラフ問題（問1〜問7）"）の出現位置ごとに、以降のブロックの
  // グラフ種別タイトルを決める。DBのtitleは既存投入例に合わせ「（問N〜問M）」を除いた形にする。
  const sectionRe = /<h1 class="section">([^<]+)<\/h1>/g;
  const sectionMatches = [...raw.matchAll(sectionRe)].map((m) => ({
    index: m.index!,
    title: m[1].replace(/（問[^）]*）/, "").trim(),
  }));

  const questionRe = /<div class="question">([\s\S]*?)<\/div>\s*(?=(?:<div class="question">|<h1 class="section">|<\/body>))/g;
  const blocks = [...raw.matchAll(questionRe)];

  const questions: ParsedQuestion[] = blocks.map((block) => {
    const body = block[1];
    const index = block.index!;

    let sectionTitle = sectionMatches[0]?.title ?? "";
    for (const s of sectionMatches) {
      if (s.index <= index) sectionTitle = s.title;
      else break;
    }

    const numberMatch = body.match(/<h2>(問\d+)<\/h2>/);
    if (!numberMatch) throw new Error("question number not found");
    const number = numberMatch[1];

    const imgMatch = body.match(/<img src="(data:image\/[a-zA-Z]+;base64,[^"]+)"/);
    if (!imgMatch) throw new Error(`image not found for ${number}`);
    const imageDataUri = imgMatch[1];

    const promptMatch = body.match(/<p class="prompt"><strong>問題<\/strong>[:：]\s*([\s\S]*?)<\/p>/);
    if (!promptMatch) throw new Error(`prompt not found for ${number}`);
    const questionText = promptMatch[1].trim();

    const choiceRe = /<div class="choice( correct)?">([A-E])[:：]([^<]+)<\/div>/g;
    const choiceMatches = [...body.matchAll(choiceRe)];
    if (choiceMatches.length !== 5) {
      throw new Error(`expected 5 choices for ${number}, got ${choiceMatches.length}`);
    }
    const choices = choiceMatches.map((m) => ({
      letter: m[2],
      text: m[3].trim(),
      correct: Boolean(m[1]),
    }));
    if (choices.filter((c) => c.correct).length !== 1) {
      throw new Error(`expected exactly 1 correct choice for ${number}`);
    }

    const answerMatch = body.match(
      /<div class="answer"><strong>正解[:：]([A-E])<\/strong><p>([\s\S]*?)<\/p><\/div>/
    );
    if (!answerMatch) throw new Error(`answer block not found for ${number}`);
    const correctLetter = answerMatch[1];
    const explanation = answerMatch[2].trim();

    if (!choices.find((c) => c.letter === correctLetter && c.correct)) {
      throw new Error(`correct letter mismatch for ${number}`);
    }

    return { number, title: sectionTitle, questionText, imageDataUri, choices, explanation };
  });

  console.log(`Parsed ${questions.length} questions.`);
  if (questions.length !== 27) {
    throw new Error(`Expected 27 questions, got ${questions.length}`);
  }

  const LETTERS = ["A", "B", "C", "D", "E"];

  function shuffle<T>(arr: T[]): T[] {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  const payload = questions.map((q) => {
    const correctChoice = q.choices.find((c) => c.correct)!;
    const shuffled = shuffle(q.choices);
    const correctAnswer = shuffled.findIndex((c) => c.correct);
    const newLetter = LETTERS[correctAnswer];

    const letterRefPattern = new RegExp(`選択肢${correctChoice.letter}が正解`, "g");
    if (!letterRefPattern.test(q.explanation)) {
      throw new Error(`explanation for ${q.number} does not reference 選択肢${correctChoice.letter}が正解`);
    }
    const explanation = q.explanation.replace(letterRefPattern, `選択肢${newLetter}が正解`);

    return {
      category: CATEGORY,
      subCategory: SUB_CATEGORY,
      title: q.title,
      questionText: q.questionText,
      options: shuffled.map((c) => c.text),
      correctAnswer,
      explanation: [explanation],
      difficulty: 4,
      status: "published",
      originalityNote: ORIGINALITY_NOTE,
      imageDataUri: q.imageDataUri,
    };
  });

  writeFileSync(
    new URL("./seed_gab_quantitative_graph_set3.json", import.meta.url),
    JSON.stringify({ questions: payload })
  );
  console.log(`Generated payload for ${payload.length} questions.`);
}

main();
