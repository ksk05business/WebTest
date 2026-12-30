// 玉手箱「計数」の四則逆算に追加投入するパーサースクリプト。
// ソース: C:\Users\Keisuke Fukui\Downloads\tamatebako_shisoku_renshuu.md
// → category: tamatebako_math, sub_category: 四則逆算
//
// ソースは「類題」1ブロックにつき(1)(2)(3)の3小問（各5択）＋まとめの解答解説を持つ形式のため、
// 1小問＝DB1行に分解して投入する（15類題×3小問＝45問）。既存データ（question_text:
// "次の計算式を解き、最も適切なものを一つ選びなさい。\n\n<式>"、1行1式のシンプルな四則逆算）と
// 形式を揃えた。パターン⑤（□が2箇所に同じ値で入る形式）のみ、式に□が2つ含まれることを検知して
// 「（□には同じ値が入る）」の注記を設問文に付加する。
//
// 正解は各小問の解答解説の末尾「・・・（答）」直前の値（数値・分数・%表記）を選択肢と突き合わせて特定する。
// ソースには誤答ごとの解説が無いため、explanationは正解の導出過程1件のみとする。
//
// 実行: node scripts/seed-tamatebako-math-shisoku-gyakusan.mts
// → scripts/seed_tamatebako_math_shisoku_gyakusan.json を生成（コミットしない）。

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
  const raw = "\n" + readFileSync(srcPath, "utf-8");
  const parts = raw.split(/\n### 類題(\S+)\n/);
  const blocks: { label: string; text: string }[] = [];
  for (let i = 1; i < parts.length; i += 2) blocks.push({ label: parts[i], text: parts[i + 1] });
  console.log(`${srcPath}: ${blocks.length} blocks`);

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
  const all = parseFile("C:\\Users\\Keisuke Fukui\\Downloads\\tamatebako_shisoku_renshuu.md");

  console.log(`Built ${all.length} questions total.`);
  writeFileSync(
    new URL("./seed_tamatebako_math_shisoku_gyakusan.json", import.meta.url),
    JSON.stringify({ questions: all }, null, 2)
  );
  console.log("Wrote scripts/seed_tamatebako_math_shisoku_gyakusan.json");
}

main();
