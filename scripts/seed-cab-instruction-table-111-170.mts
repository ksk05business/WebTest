// CABの「命令表」練習問題(問題111〜170、計60問)をD1に追加投入する一度きりのスクリプト。
// 前回までの投入分（問題1〜110）と同じ形式・同じ命令一覧。2つのMarkdownファイル
// (111-140問, 141-170問)を1バッチとしてまとめて処理する。
import { readFileSync, writeFileSync } from "node:fs";

const SOURCES = [
  { path: "C:/Users/Keisuke Fukui/Downloads/CAB命令表問題集_111-140問.md", label: "111-140問目", expected: 30 },
  { path: "C:/Users/Keisuke Fukui/Downloads/CAB命令表問題集_141-170問.md", label: "141-170問目", expected: 30 },
];
const EXISTING_DB_EXPORT = "scripts/tmp-existing-instr-111.json";

const LEGEND_TABLE = {
  title: "命令一覧（全問共通）",
  headers: ["記号", "名称", "効果"],
  rows: [
    ["←", "左右反転", "その行の図形を左右反転させる"],
    ["↓", "上下反転", "その行の図形を上下反転させる"],
    ["↻", "90度回転", "その行の図形を時計回りに90度回転させる"],
    ["⇄", "塗り⇔輪郭反転", "その行の図形の「塗りつぶし」と「輪郭のみ」を入れ替える"],
    ["G", "入れ替え", "その行の図形を、直前の行の図形（その時点での状態）と入れ替える"],
    ["⊖", "次を消す", "次の行の図形を消して空欄にする"],
    ["⊗", "次を取り消す", "次の行に書かれた命令を実行しない（その行の図形は変化しない）"],
    ["⇅", "並べ替え", "図の指示通りに、行全体の並び順を変更する（指示内容は問題ごとに異なる）"],
  ],
};

const COMMON_NOTE =
  "命令表の命令を上から順に実行し、結果の図形群を選びなさい。\n" +
  "※ ◆★●○等の対称図形は反転・回転しても見た目が変化しません。半円◐◑◒◓・四分円◴◵◶◷は変化するので注意。";

type ParsedQuestion = {
  num: number;
  sourceLabel: string;
  titleNote?: string;
  shapesLine: string;
  ordersLine: string;
  options: string[];
  correctIndex: number;
  explanation: string;
};

const blockPattern = /## 問題(\d+)([^\n]*)\n\n([\s\S]*?)\n\n---/g;

const parsed: ParsedQuestion[] = [];
for (const source of SOURCES) {
  const text = readFileSync(source.path, "utf8");
  let countInSource = 0;
  for (const m of text.matchAll(blockPattern)) {
    const num = Number(m[1]);
    const titleSuffix = m[2].trim();
    const body = m[3];

    const shapesMatch = body.match(/\*\*図形\*\*[：:]\s*(.+)/);
    const ordersMatch = body.match(/\*\*命令\*\*[：:]\s*(.+)/);
    if (!shapesMatch || !ordersMatch) {
      throw new Error(`[${source.label}] 問${num}: 図形/命令の行が見つかりません`);
    }

    const optionMatches = [...body.matchAll(/^- ([A-D])\. (.+)$/gm)];
    if (optionMatches.length !== 4) {
      throw new Error(`[${source.label}] 問${num}: 選択肢が4つではありません (${optionMatches.length}件)`);
    }
    const options = optionMatches.map((om) => om[2].trim());

    const answerMatch = body.match(/\*\*解答[：:]\s*([A-D])\*\*/);
    if (!answerMatch) throw new Error(`[${source.label}] 問${num}: 解答が見つかりません`);
    const correctIndex = "ABCD".indexOf(answerMatch[1]);

    const explanationMatch = body.match(/\*\*解説\*\*[：:]\s*([\s\S]+)/);
    if (!explanationMatch) throw new Error(`[${source.label}] 問${num}: 解説が見つかりません`);
    const explanation = explanationMatch[1].trim();

    parsed.push({
      num,
      sourceLabel: source.label,
      titleNote: titleSuffix.replace(/[（）]/g, "") || undefined,
      shapesLine: shapesMatch[1].trim(),
      ordersLine: ordersMatch[1].trim(),
      options,
      correctIndex,
      explanation,
    });
    countInSource++;
  }
  if (countInSource !== source.expected) {
    throw new Error(`[${source.label}] ${source.expected}問のはずが${countInSource}問しかパースできませんでした`);
  }
  console.log(`パース完了: [${source.label}] ${countInSource}問`);
}
console.log(`パース合計: ${parsed.length}問`);

// 図形・命令の組み合わせが既存問題(1〜110)と完全一致するものは重複として除外する
const existingRows: { question_text: string }[] = JSON.parse(readFileSync(EXISTING_DB_EXPORT, "utf8"))[0].results;
const existingSignatures = new Set(
  existingRows.map((r) => {
    const shapes = r.question_text.match(/図形：(.+)/)?.[1] ?? "";
    const orders = r.question_text.match(/命令：(.+)/)?.[1] ?? "";
    return `${shapes.trim()}|${orders.trim()}`;
  })
);
// 111〜170内部での重複（同一バッチ内の重複）も念のため検出する
const seenInThisBatch = new Set<string>();
const deduped = parsed.filter((q) => {
  const sig = `${q.shapesLine}|${q.ordersLine}`;
  if (existingSignatures.has(sig)) {
    console.log(`[重複除外] [${q.sourceLabel}] 問${q.num}: 既存の問題1〜110と図形・命令が完全一致するため除外します`);
    return false;
  }
  if (seenInThisBatch.has(sig)) {
    console.log(`[重複除外] [${q.sourceLabel}] 問${q.num}: このバッチ内で図形・命令が完全一致する問題が既にあるため除外します`);
    return false;
  }
  seenInThisBatch.add(sig);
  return true;
});
console.log(`重複除外後: ${deduped.length}問`);

function shuffleWithMap(options: string[]): { shuffled: string[]; oldToNewLabel: Record<string, string> } {
  const labels = ["A", "B", "C", "D"];
  const indices = [0, 1, 2, 3];
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  const shuffled = indices.map((i) => options[i]);
  const oldToNewLabel: Record<string, string> = {};
  indices.forEach((oldIndex, newIndex) => {
    oldToNewLabel[labels[oldIndex]] = labels[newIndex];
  });
  return { shuffled, oldToNewLabel };
}

function remapExplanationLabels(explanation: string, oldToNewLabel: Record<string, string>): string {
  let result = explanation;
  const placeholder = (label: string) => `__LABEL_${label}__`;
  for (const [oldLabel, newLabel] of Object.entries(oldToNewLabel)) {
    result = result.replace(new RegExp(`${oldLabel}=`, "g"), `${placeholder(newLabel)}=`);
  }
  for (const label of ["A", "B", "C", "D"]) {
    result = result.replace(new RegExp(placeholder(label), "g"), label);
  }
  return result;
}

function sqlEscape(s: string): string {
  return s.replace(/'/g, "''");
}

const lines: string[] = [];
for (const q of deduped) {
  const { shuffled, oldToNewLabel } = shuffleWithMap(q.options);
  const newCorrectLabel = oldToNewLabel["ABCD"[q.correctIndex]];
  const newCorrectIndex = "ABCD".indexOf(newCorrectLabel);
  const remappedExplanation = remapExplanationLabels(q.explanation, oldToNewLabel);

  const questionText = `${COMMON_NOTE}\n\n図形：${q.shapesLine}\n命令：${q.ordersLine}`;
  const explanationArr = [remappedExplanation];
  const title = q.titleNote ? `命令表（${q.titleNote}）` : undefined;

  const optionsJson = JSON.stringify(shuffled);
  const explanationJson = JSON.stringify(explanationArr);
  const tablesJson = JSON.stringify([LEGEND_TABLE]);

  const titleSql = title ? `'${sqlEscape(title)}'` : "NULL";

  lines.push(
    `INSERT INTO questions (category, sub_category, title, question_text, tables_json, options, correct_answer, explanation, difficulty, status, originality_note, is_mock_only) VALUES ('cab_ability', '命令表', ${titleSql}, '${sqlEscape(
      questionText
    )}', '${sqlEscape(tablesJson)}', '${sqlEscape(optionsJson)}', ${newCorrectIndex}, '${sqlEscape(
      explanationJson
    )}', 3, 'published', 'ユーザー提供のCAB形式「命令表」オリジナル問題(111-170問目)。市販教材・書籍からの引用なし。', 0);`
  );
}

writeFileSync("scripts/cab-instruction-table-111-170-seed.sql", lines.join("\n") + "\n", "utf8");
console.log(`SQL生成完了: scripts/cab-instruction-table-111-170-seed.sql (${lines.length}件)`);
