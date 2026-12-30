import { readFileSync, writeFileSync } from "node:fs";

function esc(s) {
  return s.replace(/'/g, "''");
}

const { questions } = JSON.parse(readFileSync("scripts/seed_tgweb_dodecahedron_net_10.json", "utf-8"));

const lines = questions.map((q) => {
  const options = JSON.stringify(q.options);
  const explanation = JSON.stringify(q.explanation);
  return `INSERT INTO questions (category, sub_category, title, question_text, options, correct_answer, explanation, difficulty, status, originality_note, image_data_uri, is_reviewed) VALUES ('${esc(
    q.category
  )}', '${esc(q.subCategory)}', '${esc(q.title)}', '${esc(q.questionText)}', '${esc(options)}', ${q.correctAnswer}, '${esc(
    explanation
  )}', ${q.difficulty}, '${esc(q.status)}', '${esc(q.originalityNote)}', '${esc(q.imageDataUri)}', 0);`;
});

writeFileSync("scripts/insert-tgweb-dodecahedron-net-10.sql", lines.join("\n") + "\n", "utf-8");
console.log(`Wrote ${lines.length} INSERT statements to scripts/insert-tgweb-dodecahedron-net-10.sql`);
