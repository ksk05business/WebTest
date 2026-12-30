// SPI言語「長文読解」に追加20長文（第11〜30問、各3設問=60問）を投入するためのパーサースクリプト。
// ソース: C:\Users\Keisuke Fukui\Downloads\SPI_長文読解_演習問題20題_追加分.md
//
// 2つの出題パターンが交互に登場する（奇数=パターンA、偶数=パターンB）:
//   パターンA: 空欄2箇所（A・B）の穴埋め + 筆者の主張問題（問1/問2/問3とも4択、選択肢は語句そのもの）
//   パターンB: 太字指示語問題 + 挿入位置問題 + 内容合致問題（同じく4択）
//
// パターンBの「挿入位置」問題（問2）は、ソースの本文中に本来除去されているべき挿入文が
// そのまま埋め込まれた状態で書かれている（ソース側の注記の通り）。本文中の正解マーカー
// （例:「（　C　）」）の直後から次の句点までを挿入文として機械的に抽出し、本文から
// その一文だけを取り除いた「空所付き本文」を問2専用に再構成する。
//
// 元データは正解が特定の記号に偏っており（特に問3は20問中19問がB）、各設問の4択を
// シャッフルして投入する。解説文の多くは「〜Bが正解です。」のように選択肢記号を直接
// 参照しているため、シャッフル後は該当箇所の記号を新しい位置へ書き換える
// （文中の「（B）」のような丸括弧付き参照、および文末の「Xが正解です。/Xと一致します。/
// Xと合致します。」の両方に対応）。
//
// 実行: node scripts/seed-spi-verbal-long-reading-11-30.mts
// → scripts/seed_spi_verbal_long_reading_11_30.json を生成（コミットしない）。

import { readFileSync, writeFileSync } from "node:fs";

const SRC_PATH = "C:\\Users\\Keisuke Fukui\\Downloads\\SPI_長文読解_演習問題20題_追加分.md";
const LETTERS = ["A", "B", "C", "D"] as const;

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// 解説文中の選択肢記号への参照を、シャッフル後の新しい記号へ書き換える。
// - 丸括弧参照（スペース無し）: 「実践（B）を指すため」→「実践（D）を指すため」
// - 文末の定型句: 「〜Bが正解です。」「〜Bと一致します。」「〜Bと合致します。」
function rewriteLetterReferences(explanation: string, oldLetter: string, newLetter: string): string {
  if (oldLetter === newLetter) return explanation;
  let result = explanation.split(`（${oldLetter}）`).join(`（${newLetter}）`);
  const trailingRe = new RegExp(
    `${oldLetter}(が(?:最も適切な|最も)?正解です。|と(?:一致|合致)します。)\\s*$`
  );
  result = result.replace(trailingRe, `${newLetter}$1`);
  return result;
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

// 選択肢は「A：xxx　B：xxx　C：xxx　D：xxx」の1行形式と、選択肢が長文のため
// A〜Dそれぞれが独立した行になる複数行形式の両方が混在するため、両対応させる。
function parseOptionsBlock(optionLines: string[], label: string): { letter: string; text: string }[] {
  const raw =
    optionLines.length === 1
      ? optionLines[0].split(/　(?=[A-D]：)/).map((s) => s.trim()).filter(Boolean)
      : optionLines.map((s) => s.trim()).filter(Boolean);
  if (raw.length !== 4) throw new Error(`${label}: expected 4 options, got ${raw.length}: ${optionLines.join(" / ")}`);
  return raw.map((opt) => {
    const m = opt.match(/^([A-D])：(.+)$/);
    if (!m) throw new Error(`${label}: bad option "${opt}"`);
    return { letter: m[1], text: m[2] };
  });
}

function main() {
  const raw = "\n" + readFileSync(SRC_PATH, "utf-8");
  const parts = raw.split(/\n## 第(\d+)問（テーマ：(.+?)）\n/);
  const blocks: { num: string; theme: string; text: string }[] = [];
  for (let i = 1; i < parts.length; i += 3) {
    blocks.push({ num: parts[i], theme: parts[i + 1], text: parts[i + 2] });
  }
  console.log(`Found ${blocks.length} passage blocks.`);

  const allQuestions: Question[] = [];
  let nextGroupId = 12001;
  const gapSentenceLog: string[] = [];

  for (const block of blocks) {
    const { num, theme, text } = block;
    const isPatternB = parseInt(num, 10) % 2 === 0;

    const qRe = /\*\*問(\d)\*\*：([\s\S]+?)\n\n(?=\*\*問\d\*\*|\*\*正解)/g;
    const qMatches = [...text.matchAll(qRe)];
    if (qMatches.length !== 3) {
      throw new Error(`第${num}問: expected 3 sub-questions, got ${qMatches.length}`);
    }
    const passage = text.slice(0, qMatches[0].index).trim();

    const parsedQ = qMatches.map((m, i) => {
      const blockLines = m[2].split("\n");
      const optStart = blockLines.findIndex((l) => /^[A-D]：/.test(l.trim()));
      if (optStart === -1) throw new Error(`第${num}問 問${i + 1}: could not find options`);
      return {
        stem: blockLines.slice(0, optStart).join("\n").trim(),
        optionLines: blockLines.slice(optStart).map((l) => l.trim()),
      };
    });

    const correctLineMatch = text.match(
      /\*\*正解：問1：([A-D])[　\s]*問2：([A-D])[　\s]*問3：([A-D])\*\*/
    );
    if (!correctLineMatch) throw new Error(`第${num}問: could not find 正解 line`);
    const oldLetters = [correctLineMatch[1], correctLineMatch[2], correctLineMatch[3]];

    const kaisetsuIdx = text.indexOf("【解説】");
    if (kaisetsuIdx === -1) throw new Error(`第${num}問: could not find 【解説】`);
    const kaisetsuBlock = text.slice(kaisetsuIdx + "【解説】".length);
    const explRe = /問(\d)：([\s\S]+?)(?=\n\n問\d：|\n\n---|$)/g;
    const explMatches = [...kaisetsuBlock.matchAll(explRe)];
    if (explMatches.length !== 3) {
      throw new Error(`第${num}問: expected 3 explanations, got ${explMatches.length}`);
    }
    const oldExplanations = [explMatches[0][2].trim(), explMatches[1][2].trim(), explMatches[2][2].trim()];

    const groupId = nextGroupId++;

    for (let qIdx = 0; qIdx < 3; qIdx++) {
      const { stem: stemRaw, optionLines } = parsedQ[qIdx];
      const options = parseOptionsBlock(optionLines, `第${num}問 問${qIdx + 1}`);
      const oldLetter = oldLetters[qIdx];
      const correctOldIdx = LETTERS.indexOf(oldLetter as (typeof LETTERS)[number]);
      if (correctOldIdx === -1 || options[correctOldIdx].letter !== oldLetter) {
        throw new Error(`第${num}問 問${qIdx + 1}: correct letter mismatch`);
      }
      const correctText = options[correctOldIdx].text;

      let stem = stemRaw.trim();
      let questionPassage = passage;

      // パターンBの問2（挿入位置問題）: 本文中の正解マーカー直後の一文を抽出し、
      // 本文からその一文を取り除いた「空所付き本文」を作る。
      if (isPatternB && qIdx === 1) {
        const marker = `（　${oldLetter}　）`;
        const markerIdx = passage.indexOf(marker);
        if (markerIdx === -1) throw new Error(`第${num}問 問2: marker ${marker} not found in passage`);
        const afterMarker = passage.slice(markerIdx + marker.length);
        const periodIdx = afterMarker.indexOf("。");
        if (periodIdx === -1) throw new Error(`第${num}問 問2: could not find sentence end after marker`);
        const gapSentence = afterMarker.slice(0, periodIdx + 1);
        gapSentenceLog.push(`第${num}問 問2 [marker ${oldLetter}]: ${gapSentence}`);

        questionPassage =
          passage.slice(0, markerIdx + marker.length) + passage.slice(markerIdx + marker.length + gapSentence.length);
        stem = `次の文が入る位置として最も適切なものを選びなさい。\n「${gapSentence}」`;
      }

      const tagged = options.map((o) => ({ text: o.text, isCorrect: o.text === correctText }));
      if (tagged.filter((t) => t.isCorrect).length !== 1) {
        throw new Error(`第${num}問 問${qIdx + 1}: could not uniquely identify correct option text`);
      }
      const shuffled = shuffle(tagged);
      const newCorrectIdx = shuffled.findIndex((o) => o.isCorrect);
      const uniqueTexts = new Set(shuffled.map((o) => o.text));
      if (uniqueTexts.size !== shuffled.length) {
        throw new Error(`第${num}問 問${qIdx + 1}: duplicate option text after shuffle`);
      }
      const newLetter = LETTERS[newCorrectIdx];

      // パターンBの問2は選択肢のテキスト自体が本文中の位置マーカー（例:「（　C　）」）であり、
      // 解説文中の「（C）」はマーカー（本文中の位置）への言及であって選択肢記号ではないため、
      // シャッフルしても書き換えてはいけない（書き換えると本文の位置と矛盾する解説になる）。
      const explanation =
        isPatternB && qIdx === 1
          ? oldExplanations[qIdx]
          : rewriteLetterReferences(oldExplanations[qIdx], oldLetter, newLetter);

      allQuestions.push({
        category: "verbal",
        subCategory: "長文読解",
        title: theme,
        questionText: `${questionPassage}\n\n【設問】\n${stem}`,
        options: shuffled.map((o) => o.text),
        correctAnswer: newCorrectIdx,
        explanation: [explanation],
        difficulty: 3,
        status: "published",
        originalityNote: "オリジナルで書き下ろした文章題（既存の記事・書籍等からの引用なし）。",
        passageGroupId: groupId,
      });
    }
  }

  console.log(`Built ${allQuestions.length} questions across ${nextGroupId - 12001} passage groups.`);
  console.log("\n--- パターンB 問2 抽出文一覧（目視確認用） ---");
  gapSentenceLog.forEach((l) => console.log(l));

  const dist: Record<number, number> = {};
  allQuestions.forEach((q) => (dist[q.correctAnswer] = (dist[q.correctAnswer] ?? 0) + 1));
  console.log("\ncorrect_answer distribution:", dist);

  writeFileSync(
    new URL("./seed_spi_verbal_long_reading_11_30.json", import.meta.url),
    JSON.stringify({ questions: allQuestions }, null, 2)
  );
  console.log("Wrote scripts/seed_spi_verbal_long_reading_11_30.json");
}

main();
