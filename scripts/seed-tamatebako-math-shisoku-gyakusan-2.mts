// 玉手箱「計数」の四則逆算に追加投入するパーサースクリプト（第2弾）。
// ソース: C:\Users\Keisuke Fukui\Downloads\tamatebako_shisoku_renshuu (1).md
// → category: tamatebako_math, sub_category: 四則逆算
//
// このファイルは前回投入済み（類題1-1〜1-3, 2-1〜2-3, 3-1〜3-3, 4-1〜4-3, 5-1〜5-3、45問、
// scripts/seed-tamatebako-math-shisoku-gyakusan.mtsで投入済み）と同一内容の冒頭部分に加え、
// 末尾に「# 追加問題（36問）」以降として類題1-4〜1-6, 2-4〜2-5, 3-4〜3-5, 4-4〜4-5, 5-4〜5-6
// （12類題×3小問＝36問）が新規に追加されている。二重投入を避けるため「# 追加問題」以降のみを対象にする。
//
// パース方式は前回と同一（1類題=3小問をDB1行ずつに分解、正解は選択肢と数値として突き合わせ）。
//
// 実行: node scripts/seed-tamatebako-math-shisoku-gyakusan-2.mts
// → scripts/seed_tamatebako_math_shisoku_gyakusan_2.json を生成（コミットしない）。

import { readFileSync, writeFileSync } from "node:fs";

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

const subRe = /（(\d)）(.+)\n+((?:-\s.+\n)+)/g;
const explRe = /（(\d)）(.+?)・・・（答）/g;

// 選択肢と解答解説の答えが「0.5」対「1/2」のように表記違いで一致しない場合があるため、
// 数値として評価して比較する（分数・%表記・小数を統一的に扱う）。
function parseValue(s: string): number {
  if (s.endsWith("%")) return parseFloat(s.slice(0, -1)) / 100;
  if (s.includes("/")) {
    const [a, b] = s.split("/").map(Number);
    return a / b;
  }
  return parseFloat(s);
}

function parseFile(srcPath: string): Question[] {
  const fullRaw = readFileSync(srcPath, "utf-8");
  const marker = "# 追加問題";
  const markerIdx = fullRaw.indexOf(marker);
  if (markerIdx === -1) throw new Error(`"${marker}" が見つかりません`);
  const raw = "\n" + fullRaw.slice(markerIdx);

  const parts = raw.split(/\n### 類題(\S+)\n/);
  const blocks: { label: string; text: string }[] = [];
  for (let i = 1; i < parts.length; i += 2) blocks.push({ label: parts[i], text: parts[i + 1] });
  console.log(`${srcPath} (追加問題以降): ${blocks.length} blocks`);

  const questions: Question[] = [];

  for (const block of blocks) {
    const explHeaderIdx = block.text.indexOf("【解答＆解説】");
    if (explHeaderIdx === -1) throw new Error(`類題${block.label}: 解答＆解説が見つかりません`);
    const subText = block.text.slice(0, explHeaderIdx);
    const explText = block.text.slice(explHeaderIdx);

    const subs: { num: string; formula: string; options: string[] }[] = [];
    for (const m of subText.matchAll(subRe)) {
      const [, num, formula, bulletsRaw] = m;
      const options = bulletsRaw
        .split("\n")
        .map((l) => l.replace(/^-\s*/, "").trim())
        .filter(Boolean);
      subs.push({ num, formula: formula.trim(), options });
    }
    if (subs.length !== 3) {
      throw new Error(`類題${block.label}: 小問が3件見つかりませんでした（${subs.length}件）`);
    }

    const explanations = new Map<string, string>();
    for (const m of explText.matchAll(explRe)) {
      const [, num, body] = m;
      explanations.set(num, body.trim());
    }
    if (explanations.size !== 3) {
      throw new Error(`類題${block.label}: 解説が3件見つかりませんでした（${explanations.size}件）`);
    }

    for (const sub of subs) {
      const explanationBody = explanations.get(sub.num);
      if (!explanationBody) throw new Error(`類題${block.label}(${sub.num}): 対応する解説がありません`);

      const answerMatch = explanationBody.match(/([0-9/.%]+)$/);
      if (!answerMatch) {
        throw new Error(`類題${block.label}(${sub.num}): 解説末尾から答えの値を抽出できませんでした`);
      }
      const answerValue = answerMatch[1];
      const answerNum = parseValue(answerValue);
      const correctAnswer = sub.options.findIndex((o) => Math.abs(parseValue(o) - answerNum) < 1e-9);
      if (correctAnswer === -1) {
        throw new Error(
          `類題${block.label}(${sub.num}): 答え"${answerValue}"が選択肢[${sub.options.join(", ")}]に見つかりません`
        );
      }

      const sameValueCount = (sub.formula.match(/□/g) ?? []).length;
      const instruction =
        sameValueCount > 1
          ? "次の計算式を解き、最も適切なものを一つ選びなさい（□には同じ値が入る）。"
          : "次の計算式を解き、最も適切なものを一つ選びなさい。";

      questions.push({
        category: "tamatebako_math",
        subCategory: "四則逆算",
        title: null,
        questionText: `${instruction}\n\n${sub.formula}`,
        options: sub.options,
        correctAnswer,
        explanation: [explanationBody],
        difficulty: 3,
        status: "published",
        originalityNote: "オリジナルで書き下ろした計算問題（既存教材からの引用なし）。",
      });
    }
  }
  return questions;
}

function main() {
  const all = parseFile("C:\\Users\\Keisuke Fukui\\Downloads\\tamatebako_shisoku_renshuu (1).md");

  console.log(`Built ${all.length} questions total.`);
  writeFileSync(
    new URL("./seed_tamatebako_math_shisoku_gyakusan_2.json", import.meta.url),
    JSON.stringify({ questions: all }, null, 2)
  );
  console.log("Wrote scripts/seed_tamatebako_math_shisoku_gyakusan_2.json");
}

main();
