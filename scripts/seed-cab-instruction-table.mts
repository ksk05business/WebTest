// CABの「命令表」練習問題として、ユーザー提供のオリジナル問題20問をD1に投入する
// 一度きりのスクリプト。category="cab_ability" / sub_category="命令表"
// （src/data/practiceUnits.tsのCAB_PRACTICE_UNIT_GROUPSと一致させる）。
//
// 全問共通の命令一覧は、質問のたびに確認できるよう各行のtables_json（TableBlock）として
// 埋め込む（1問ごとに同じ表を持たせる。表そのものは質問の一部ではなく共通の凡例）。
// 選択肢は必ずシャッフルしてから投入する（question-bankスキルの既存ルール）。
// 元の解説文中の「B=…／C=…／D=…」という記号参照は、シャッフル後のラベルに
// 対応する内容へ機械的に付け替える（シャッフルすると意味がズレるため）。
import { readFileSync, writeFileSync } from "node:fs";

const SOURCE = "C:/Users/Keisuke Fukui/Downloads/CAB命令表問題集_20問.md";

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
  titleNote?: string;
  shapesLine: string;
  ordersLine: string;
  options: string[]; // A,B,C,D の順
  correctIndex: number; // 0-3
  explanation: string;
};

const text = readFileSync(SOURCE, "utf8");

// 「## 問題N」〜次の"---"までのブロックを切り出す（例題は「## 例題」なので対象外）
const blockPattern = /## 問題(\d+)([^\n]*)\n\n([\s\S]*?)\n\n---/g;

const parsed: ParsedQuestion[] = [];
for (const m of text.matchAll(blockPattern)) {
  const num = Number(m[1]);
  const titleSuffix = m[2].trim(); // 例: "（並べ替え命令を含む）"
  const body = m[3];

  const shapesMatch = body.match(/\*\*図形\*\*[：:]\s*(.+)/);
  const ordersMatch = body.match(/\*\*命令\*\*[：:]\s*(.+)/);
  if (!shapesMatch || !ordersMatch) {
    throw new Error(`問${num}: 図形/命令の行が見つかりません`);
  }

  const optionMatches = [...body.matchAll(/^- ([A-D])\. (.+)$/gm)];
  if (optionMatches.length !== 4) {
    throw new Error(`問${num}: 選択肢が4つではありません (${optionMatches.length}件)`);
  }
  const options = optionMatches.map((om) => om[2].trim());

  const answerMatch = body.match(/\*\*解答[：:]\s*([A-D])\*\*/);
  if (!answerMatch) throw new Error(`問${num}: 解答が見つかりません`);
  const correctIndex = "ABCD".indexOf(answerMatch[1]);

  const explanationMatch = body.match(/\*\*解説\*\*[：:]\s*([\s\S]+)/);
  if (!explanationMatch) throw new Error(`問${num}: 解説が見つかりません`);
  const explanation = explanationMatch[1].trim();

  parsed.push({
    num,
    titleNote: titleSuffix.replace(/[（）]/g, "") || undefined,
    shapesLine: shapesMatch[1].trim(),
    ordersLine: ordersMatch[1].trim(),
    options,
    correctIndex,
    explanation,
  });
}

if (parsed.length !== 20) {
  throw new Error(`20問のはずが${parsed.length}問しかパースできませんでした`);
}
console.log(`パース完了: ${parsed.length}問`);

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
  // 「B=…」のような記号参照を、シャッフル後の新しいラベルに一括置換する。
  // 一時的なプレースホルダーを経由して、A→B→C→Dのような玉突き置換の衝突を避ける。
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
for (const q of parsed) {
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
    )}', 3, 'published', 'ユーザー提供のCAB形式「命令表」オリジナル問題20問。市販教材・書籍からの引用なし。', 0);`
  );
}

writeFileSync("scripts/cab-instruction-table-seed.sql", lines.join("\n") + "\n", "utf8");
console.log(`SQL生成完了: scripts/cab-instruction-table-seed.sql (${lines.length}件)`);
