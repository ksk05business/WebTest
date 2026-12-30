// scripts/seed-tgweb-suiron-2-3.mts（43問）と手動作成のscripts/seed_tgweb_suiron_propositions.json
// （命題・論理9問）をマージし、後者の選択肢をシャッフルしてから1つのJSONにまとめる。
//
// 実行: node scripts/merge-tgweb-suiron.mts
// → scripts/seed_tgweb_suiron_all.json を生成（コミットしない）。

import { readFileSync, writeFileSync } from "node:fs";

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
  title: string | null;
  questionText: string;
  options: string[];
  correctAnswer: number;
  explanation: string[];
  difficulty: number;
  status: string;
  originalityNote: string;
};

function main() {
  const auto: { questions: Question[] } = JSON.parse(
    readFileSync(new URL("./seed_tgweb_suiron_2_3.json", import.meta.url), "utf-8")
  );
  const manual: { questions: Question[] } = JSON.parse(
    readFileSync(new URL("./seed_tgweb_suiron_propositions.json", import.meta.url), "utf-8")
  );

  const shuffledManual = manual.questions.map((q) => {
    const tagged = q.options.map((text, idx) => ({ text, isCorrect: idx === q.correctAnswer }));
    const shuffled = shuffle(tagged);
    const newCorrectIdx = shuffled.findIndex((o) => o.isCorrect);
    return { ...q, options: shuffled.map((o) => o.text), correctAnswer: newCorrectIdx };
  });

  const all = [...auto.questions, ...shuffledManual];
  console.log(`Merged ${auto.questions.length} + ${shuffledManual.length} = ${all.length} questions.`);

  writeFileSync(new URL("./seed_tgweb_suiron_all.json", import.meta.url), JSON.stringify({ questions: all }, null, 2));
  console.log("Wrote scripts/seed_tgweb_suiron_all.json");
}

main();
