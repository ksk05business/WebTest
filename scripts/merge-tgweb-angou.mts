// scripts/seed_tgweb_angou_file.json（20問）と、チャット本文から手動作成した
// scripts/seed_tgweb_angou_chat6.json（6問）をマージし、後者の選択肢をシャッフルしてから
// 1つのJSONにまとめる。
//
// 実行: node scripts/merge-tgweb-angou.mts
// → scripts/seed_tgweb_angou_all.json を生成（コミットしない）。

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
  const fileQs: { questions: Question[] } = JSON.parse(
    readFileSync(new URL("./seed_tgweb_angou_file.json", import.meta.url), "utf-8")
  );
  const chatQs: { questions: Question[] } = JSON.parse(
    readFileSync(new URL("./seed_tgweb_angou_chat6.json", import.meta.url), "utf-8")
  );

  const shuffledChat = chatQs.questions.map((q) => {
    const tagged = q.options.map((text, idx) => ({ text, isCorrect: idx === q.correctAnswer }));
    const shuffled = shuffle(tagged);
    const newCorrectIdx = shuffled.findIndex((o) => o.isCorrect);
    // 解説文中の「正解はA。」を新しい記号に置換する（本文はすべて末尾が「正解はA。」の定型）。
    const LETTERS5 = ["A", "B", "C", "D", "E"];
    const newLetter = LETTERS5[newCorrectIdx];
    const explanation = q.explanation.map((line) => line.replace(/正解はAとなる。|正解はA。/, `正解は${newLetter}。`));
    return { ...q, options: shuffled.map((o) => o.text), correctAnswer: newCorrectIdx, explanation };
  });

  const all = [...fileQs.questions, ...shuffledChat];
  console.log(`Merged ${fileQs.questions.length} + ${shuffledChat.length} = ${all.length} questions.`);

  writeFileSync(new URL("./seed_tgweb_angou_all.json", import.meta.url), JSON.stringify({ questions: all }, null, 2));
  console.log("Wrote scripts/seed_tgweb_angou_all.json");
}

main();
