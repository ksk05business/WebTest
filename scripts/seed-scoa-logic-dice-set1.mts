// SCOA「論理/サイコロ・空間図形」向け、ユーザー提供のサイコロ回転問題（追加40問:
// 回転順を問う問題20・出た目を問う問題20）を取り込むスクリプト。
// 元データ: C:\Users\Keisuke Fukui\Downloads\SCOA_dice_rotation_40.docx
// docxはZIPアーカイブのため、Node標準機能では展開できず、システムのunzipコマンドを
// 一時ディレクトリへ展開してから word/document.xml（本文）と word/media/*.png（展開図画像）を
// 読み取る方式にした。40問すべてに展開図の画像が1枚ずつ添付されている。
// 正解の分布（1〜5）はある程度分散していたが、他のSCOA問題集との一貫性のためスクリプト側で
// 選択肢をシャッフルする（解説文に選択肢番号への言及は無いため、シャッフル後の解説文修正は不要）。
//
// 実行: node scripts/seed-scoa-logic-dice-set1.mts
// → scripts/seed_scoa_logic_dice_set1.json を生成（このjsonファイル自体はコミットしない）。

import { execSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const SRC_PATH = "C:\\Users\\Keisuke Fukui\\Downloads\\SCOA_dice_rotation_40.docx";
const CATEGORY = "scoa_logic";
const SUB_CATEGORY = "サイコロ・空間図形";
const EXTRACT_DIR = join(tmpdir(), "scoa-dice-docx-extract");

type Item = { type: "text"; v: string } | { type: "img"; v: string };

type ParsedQuestion = {
  number: string;
  section: string;
  questionText: string;
  imageRid: string;
  choices: string[];
  correctIndex: number;
  explanation: string;
};

function extractDocx(): void {
  if (!existsSync(EXTRACT_DIR)) mkdirSync(EXTRACT_DIR, { recursive: true });
  execSync(`unzip -o "${SRC_PATH}" -d "${EXTRACT_DIR}"`, { stdio: "pipe" });
}

function parseRels(): Map<string, string> {
  const rels = readFileSync(join(EXTRACT_DIR, "word/_rels/document.xml.rels"), "utf8");
  const map = new Map<string, string>();
  for (const m of rels.matchAll(/<Relationship Id="(rId\d+)"[^>]*Target="media\/([^"]+)"/g)) {
    map.set(m[1], m[2]);
  }
  return map;
}

function parseItems(): Item[] {
  const xml = readFileSync(join(EXTRACT_DIR, "word/document.xml"), "utf8");
  const re = /<w:t[^>]*>([^<]*)<\/w:t>|<a:blip r:embed="(rId\d+)"/g;
  const items: Item[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(xml))) {
    if (m[1] !== undefined) items.push({ type: "text", v: m[1] });
    else items.push({ type: "img", v: m[2] });
  }
  return items;
}

function expectText(items: Item[], i: number, label: string): string {
  const item = items[i];
  if (!item || item.type !== "text") throw new Error(`expected text at index ${i} (${label}), got ${JSON.stringify(item)}`);
  return item.v;
}

function parseQuestions(items: Item[]): ParsedQuestion[] {
  const results: ParsedQuestion[] = [];
  let section = "";
  let i = 0;
  while (i < items.length) {
    const item = items[i];
    if (item.type === "text" && (item.v.startsWith("①") || item.v.startsWith("②"))) {
      section = item.v;
      i++;
      continue;
    }
    if (item.type === "text" && /^問\d+$/.test(item.v)) {
      const number = item.v;
      i++;
      const questionText = expectText(items, i, `${number} questionText`);
      i++;
      const imgItem = items[i];
      if (!imgItem || imgItem.type !== "img") throw new Error(`expected image after ${number}`);
      const imageRid = imgItem.v;
      i++;

      const choices: string[] = [];
      for (let c = 0; c < 5; c++) {
        const line = expectText(items, i, `${number} choice ${c + 1}`);
        i++;
        const choiceMatch = line.match(/^\d\.\s*(.+)$/);
        if (!choiceMatch) throw new Error(`bad choice format for ${number}: ${line}`);
        choices.push(choiceMatch[1].trim());
      }

      const label = expectText(items, i, `${number} label`);
      if (label !== "解答と解説") throw new Error(`expected 解答と解説 label for ${number}, got ${label}`);
      i++;

      const answerLine = expectText(items, i, `${number} answer`);
      i++;
      const answerMatch = answerLine.match(/正解は(\d)/);
      if (!answerMatch) throw new Error(`could not parse answer for ${number}: ${answerLine}`);
      const correctIndex = Number(answerMatch[1]) - 1;

      const explanationLines: string[] = [];
      while (i < items.length) {
        const next = items[i];
        if (next.type === "text" && (/^問\d+$/.test(next.v) || next.v.startsWith("①") || next.v.startsWith("②"))) break;
        if (next.type !== "text") throw new Error(`unexpected non-text item while reading explanation for ${number}`);
        explanationLines.push(next.v);
        i++;
      }

      results.push({
        number,
        section,
        questionText,
        imageRid,
        choices,
        correctIndex,
        explanation: explanationLines.join("\n"),
      });
      continue;
    }
    i++;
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

function main() {
  extractDocx();
  const relsMap = parseRels();
  const items = parseItems();
  const questions = parseQuestions(items);
  console.log(`Parsed ${questions.length} questions.`);
  if (questions.length !== 40) {
    throw new Error(`Expected 40 questions, got ${questions.length}`);
  }

  const bySection = new Map<string, number>();
  questions.forEach((q) => bySection.set(q.section, (bySection.get(q.section) ?? 0) + 1));
  console.log("By section:", Object.fromEntries(bySection));

  const payload = questions.map((q) => {
    const filename = relsMap.get(q.imageRid);
    if (!filename) throw new Error(`no media file mapped for ${q.imageRid} (${q.number})`);
    const imageBuffer = readFileSync(join(EXTRACT_DIR, "word/media", filename));
    const imageDataUri = `data:image/png;base64,${imageBuffer.toString("base64")}`;

    const indexed = q.choices.map((text, i) => ({ text, isCorrect: i === q.correctIndex }));
    const shuffled = shuffle(indexed);
    const correctAnswer = shuffled.findIndex((c) => c.isCorrect);
    if (correctAnswer === -1) throw new Error(`could not resolve correct answer for ${q.number}`);

    const title = q.section.includes("回転順") ? "サイコロ回転問題（回転順）" : "サイコロ回転問題（出た目）";

    return {
      category: CATEGORY,
      subCategory: SUB_CATEGORY,
      title,
      questionText: q.questionText,
      options: shuffled.map((c) => c.text),
      correctAnswer,
      explanation: [q.explanation],
      difficulty: 4,
      status: "published",
      originalityNote: "ユーザー提供のオリジナル問題（SCOA論理分野: サイコロの回転）",
      imageDataUri,
    };
  });

  writeFileSync(
    new URL("./seed_scoa_logic_dice_set1.json", import.meta.url),
    JSON.stringify({ questions: payload })
  );
  console.log(`Generated payload for ${payload.length} questions.`);
}

main();
