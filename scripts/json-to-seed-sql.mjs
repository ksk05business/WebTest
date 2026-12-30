// scripts/seed_*.json（{questions:[...]}形式）をINSERT文のSQLファイルに変換する一時ユーティリティ。
// tablesフィールドがある場合はtables_jsonカラムへJSON文字列として格納する。
// 使い方: node scripts/json-to-seed-sql.mjs <input.json> <output.sql>
import { readFileSync, writeFileSync } from "node:fs";

const [, , inputPath, outputPath] = process.argv;
if (!inputPath || !outputPath) {
  console.error("使い方: node scripts/json-to-seed-sql.mjs <input.json> <output.sql>");
  process.exit(1);
}

function sqlStr(value) {
  if (value === null || value === undefined) return "NULL";
  return `'${String(value).replace(/'/g, "''")}'`;
}

const data = JSON.parse(readFileSync(inputPath, "utf-8"));
const lines = [];
for (const q of data.questions) {
  const tablesJson = q.tables ? JSON.stringify(q.tables) : q.tablesJson ?? null;
  const values = [
    sqlStr(q.category),
    sqlStr(q.subCategory),
    sqlStr(q.title ?? null),
    sqlStr(q.questionText),
    sqlStr(tablesJson),
    sqlStr(JSON.stringify(q.options)),
    Number(q.correctAnswer),
    sqlStr(JSON.stringify(q.explanation)),
    Number(q.difficulty),
    sqlStr(q.status ?? "published"),
    sqlStr(q.originalityNote ?? null),
    q.passageGroupId === undefined || q.passageGroupId === null ? "NULL" : Number(q.passageGroupId),
    sqlStr(q.imageDataUri ?? null),
  ];
  lines.push(
    `INSERT INTO questions (category, sub_category, title, question_text, tables_json, options, correct_answer, explanation, difficulty, status, originality_note, passage_group_id, image_data_uri) VALUES (${values.join(", ")});`
  );
}
writeFileSync(outputPath, lines.join("\n") + "\n");
console.log(`Wrote ${lines.length} INSERT statements to ${outputPath}`);
