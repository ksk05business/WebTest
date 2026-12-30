// SCOA論理（サイコロ・空間図形／論理（推論・命題・ベン図・暗号・順序））の模試専用プール
// （questions.is_mock_only=1）が在庫目標（perCycle × STOCK_CYCLES）に届いていない分を、
// 同じ単元の練習問題（is_mock_only=0）から不足分だけ振り替えるマイグレーションSQLを生成する。
// scripts/topup-scoa-mock-stock.mts と同じ自己計算方式（SQLiteのスカラーサブクエリで実行時に
// 不足数を計算するため、環境ごとの在庫数を事前に調べる必要がない）だが、対象をscoa_logicの
// 2単元のみに絞ったもの。
//
// 実行: node scripts/topup-scoa-logic-mock-stock.mts
// → scripts/topup_scoa_logic_mock_stock.sql を生成（このsqlファイル自体はコミットしない）。

import { writeFileSync } from "node:fs";
import { EXAM_STOCK_TARGETS, STOCK_CYCLES } from "../src/data/examStockTargets.ts";

function main() {
  const targets = EXAM_STOCK_TARGETS.filter((t) => t.category === "scoa_logic");
  console.log(`Found ${targets.length} scoa_logic unit targets.`);

  const statements = targets.map((t) => {
    const target = t.perCycle * STOCK_CYCLES;
    const category = t.category.replace(/'/g, "''");
    const subCategory = t.subCategory.replace(/'/g, "''");
    return `UPDATE questions
SET is_mock_only = 1
WHERE id IN (
  SELECT id FROM questions
  WHERE category = '${category}' AND sub_category = '${subCategory}' AND is_mock_only = 0
  ORDER BY id
  LIMIT MAX(0, MIN(
    ${target} - (SELECT COUNT(*) FROM questions WHERE category = '${category}' AND sub_category = '${subCategory}' AND is_mock_only = 1),
    (SELECT COUNT(*) FROM questions WHERE category = '${category}' AND sub_category = '${subCategory}' AND is_mock_only = 0)
  ))
);`;
  });

  writeFileSync(
    new URL("./topup_scoa_logic_mock_stock.sql", import.meta.url),
    statements.join("\n\n") + "\n"
  );
  console.log(`Wrote ${statements.length} UPDATE statements to scripts/topup_scoa_logic_mock_stock.sql`);
  targets.forEach((t) => {
    console.log(`  ${t.category}::${t.subCategory} -> target ${t.perCycle * STOCK_CYCLES} (perCycle ${t.perCycle} x ${STOCK_CYCLES})`);
  });
}

main();
