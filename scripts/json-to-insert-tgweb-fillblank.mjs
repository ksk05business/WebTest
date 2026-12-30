import { readFileSync, writeFileSync } from "node:fs";

function esc(s) {
  return s.replace(/'/g, "''");
}

const { questions } = JSON.parse(readFileSync("scripts/seed_tgweb_english_fillblank_50.json", "utf-8"));

const lines = questions.map((q) => {
  const options = JSON.stringify(q.options);
  const explanation = JSON.stringify(q.explanation);
  return `INSERT INTO questions (category, sub_category, question_text, options, correct_answer, explanation, difficulty, status, originality_note, is_reviewed) VALUES ('${esc(
    q.category
  )}', '${esc(q.subCategory)}', '${esc(q.questionText)}', '${esc(options)}', ${q.correctAnswer}, '${esc(
    explanation
  )}', ${q.difficulty}, '${esc(q.status)}', '${esc(q.originalityNote)}', 0);`;
});

writeFileSync("scripts/insert-tgweb-english-fillblank-50.sql", lines.join("\n") + "\n", "utf-8");
console.log(`Wrote ${lines.length} INSERT statements to scripts/insert-tgweb-english-fillblank-50.sql`);
