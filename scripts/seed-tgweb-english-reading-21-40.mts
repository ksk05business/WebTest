// TG-WEB「英語」長文問題に、TGWEB_英語長文読解_テーマ多様化編20題.md（第21〜40問、
// 20長文×5設問=100問）を投入するパーサースクリプト。
// → category: tgweb_english, sub_category: 長文問題
//
// ソースは問題本体（本文＋設問5問、選択肢は番号1〜4）と、末尾の「解答一覧」表（正解番号）
// ＋「解説（各問の根拠）」（1長文につき5問分をまとめた1行の解説）に分かれているため、
// 両者を突き合わせて1問1行のDBレコードに変換する。
// タイトルは解答一覧表の見出し（例: 「シルクロード地図」、h2見出しの大分類ラベルより具体的）を使う。
// 既存データ（passage_group_id 901〜920）と衝突しないよう、921始まりを使う。
//
// 実行: node scripts/seed-tgweb-english-reading-21-40.mts
// → scripts/seed_tgweb_english_reading_21_40.json を生成（コミットしない）。

import { readFileSync, writeFileSync } from "node:fs";

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const SRC = "C:\\Users\\Keisuke Fukui\\Downloads\\TGWEB_英語長文読解_テーマ多様化編20題.md";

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

function main() {
  const raw = readFileSync(SRC, "utf-8");

  const answerTableRe = /\| 第(\d+)問（(.+?)） \| (\d) \| (\d) \| (\d) \| (\d) \| (\d) \|/g;
  const answerInfo = new Map<string, { title: string; correct: number[] }>();
  for (const m of raw.matchAll(answerTableRe)) {
    const [, num, title, a1, a2, a3, a4, a5] = m;
    answerInfo.set(num, { title, correct: [a1, a2, a3, a4, a5].map(Number) });
  }
  console.log(`Parsed ${answerInfo.size} answer table rows.`);

  const explBlockRe = /\*\*第(\d+)問\*\*：([\s\S]+?)(?=\n\n\*\*第\d+問\*\*|\n\n---|\n*$)/g;
  const explInfo = new Map<string, string[]>();
  for (const m of raw.matchAll(explBlockRe)) {
    const [, num, body] = m;
    const segs: string[] = [];
    const segRe = /\((\d)\)([\s\S]*?)(?=\(\d\)|$)/g;
    for (const sm of body.matchAll(segRe)) {
      segs.push(sm[2].trim());
    }
    if (segs.length !== 5) throw new Error(`第${num}問: 解説が5件見つかりませんでした（${segs.length}件）`);
    explInfo.set(num, segs);
  }
  console.log(`Parsed ${explInfo.size} explanation rows.`);

  const parts = raw.split(/\n## 第(\d+)問（.+?）\n/);
  const blocks: { num: string; text: string }[] = [];
  for (let i = 1; i < parts.length; i += 2) {
    const dashIdx = parts[i + 1].indexOf("\n\n---");
    const text = dashIdx === -1 ? parts[i + 1] : parts[i + 1].slice(0, dashIdx);
    blocks.push({ num: parts[i], text });
  }
  console.log(`Found ${blocks.length} passage blocks.`);

  const questions: Question[] = [];
  let groupId = 921;

  for (const block of blocks) {
    const num = block.num;
    const info = answerInfo.get(num);
    if (!info) throw new Error(`第${num}問: 解答一覧に見つかりません`);
    const expl = explInfo.get(num);
    if (!expl) throw new Error(`第${num}問: 解説に見つかりません`);

    const setsuIdx = block.text.indexOf("**設問**");
    if (setsuIdx === -1) throw new Error(`第${num}問: 設問セクションが見つかりません`);
    const passage = block.text.slice(0, setsuIdx).trim();
    const questionsArea = block.text.slice(setsuIdx);

    const qRe = /（(\d)）(.+?)\n((?:\d\. .+\n?)+)/g;
    const stems: { qnum: string; stem: string; options: string[] }[] = [];
    for (const qm of questionsArea.matchAll(qRe)) {
      const [, qnum, stem, optsBlock] = qm;
      const options = optsBlock
        .trim()
        .split("\n")
        .map((line) => line.replace(/^\d\.\s*/, "").trim());
      if (options.length !== 4) {
        throw new Error(`第${num}問(${qnum}): expected 4 options, got ${options.length}`);
      }
      stems.push({ qnum, stem: stem.trim(), options });
    }
    if (stems.length !== 5) throw new Error(`第${num}問: 設問が5件見つかりませんでした（${stems.length}件）`);

    const gId = groupId++;

    for (let i = 0; i < 5; i++) {
      const s = stems[i];
      if (s.qnum !== String(i + 1)) {
        throw new Error(`第${num}問: 設問順序の不一致（期待${i + 1}, 実際${s.qnum}）`);
      }
      const correctOldIdx = info.correct[i] - 1;
      if (correctOldIdx < 0 || correctOldIdx >= s.options.length) {
        throw new Error(`第${num}問(${s.qnum}): correct index out of range`);
      }
      const correctText = s.options[correctOldIdx];
      const tagged = s.options.map((text, idx) => ({ text, isCorrect: idx === correctOldIdx }));
      const uniqueTexts = new Set(tagged.map((t) => t.text));
      if (uniqueTexts.size !== tagged.length) {
        throw new Error(`第${num}問(${s.qnum}): duplicate option text`);
      }
      const shuffled = shuffle(tagged);
      const newCorrectIdx = shuffled.findIndex((o) => o.isCorrect);

      questions.push({
        category: "tgweb_english",
        subCategory: "長文問題",
        title: info.title,
        questionText: `${passage}\n\n【設問】\n${s.stem}`,
        options: shuffled.map((o) => o.text),
        correctAnswer: newCorrectIdx,
        explanation: [expl[i]],
        difficulty: 3,
        status: "published",
        originalityNote: "オリジナルで書き下ろした英文（既存記事等からの引用なし）。",
        passageGroupId: gId,
      });
    }
  }

  console.log(`Built ${questions.length} questions across ${groupId - 921} passages.`);
  writeFileSync(
    new URL("./seed_tgweb_english_reading_21_40.json", import.meta.url),
    JSON.stringify({ questions }, null, 2)
  );
  console.log("Wrote scripts/seed_tgweb_english_reading_21_40.json");
}

main();
