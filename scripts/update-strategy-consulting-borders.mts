// 戦略コンサル15社のcompany_bordersを、既存の「準備中」プレースホルダー行から実データに
// 更新する一度きりのスクリプト。対象行はすべて既存（id判明済み、industry='戦略コンサル'）。
// test_type は functions/_lib/companyBorderValidation.ts の検証ルールに合わせ、
// SPI3 | 玉手箱 | TG-WEB | GAB / C-GAB | Web-CAB | SCOA | 独自形式 のいずれかのみを使う。
import { writeFileSync } from "node:fs";

const UPDATES: {
  id: number;
  companyName: string;
  testType: string;
  borderLevel: "S" | "A" | "B" | "C";
  description: string;
}[] = [
  { id: 343, companyName: "マッキンゼー・アンド・カンパニー", testType: "独自形式", borderLevel: "S", description: "Problem Solving Game（PST）を実施。" },
  { id: 344, companyName: "ボストンコンサルティンググループ", testType: "SPI3", borderLevel: "S", description: "テストセンター受検＋独自ゲームアセスメントを実施。" },
  { id: 345, companyName: "ベイン・アンド・カンパニー", testType: "玉手箱", borderLevel: "S", description: "玉手箱＋独自ケーステストを実施。" },
  { id: 423, companyName: "A.T.カーニー", testType: "独自形式", borderLevel: "S", description: "判断推理系の問題＋英語テストを実施。" },
  { id: 426, companyName: "アーサー・ディ・リトル", testType: "TG-WEB", borderLevel: "A", description: "TG-WEBを使用。詳細な出題形式は選考ルートにより異なる場合があります。" },
  { id: 425, companyName: "ローランド・ベルガー", testType: "玉手箱", borderLevel: "A", description: "玉手箱を使用。詳細な出題形式は選考ルートにより異なる場合があります。" },
  { id: 424, companyName: "Strategy&", testType: "TG-WEB", borderLevel: "A", description: "監視型（オンライン監督付き）TG-WEBなどを実施。" },
  { id: 983, companyName: "アクセンチュア", testType: "玉手箱", borderLevel: "A", description: "戦略コンサルタント職での選考で玉手箱を使用。" },
  { id: 432, companyName: "経営共創基盤", testType: "独自形式", borderLevel: "A", description: "GPSテスト等の独自適性検査を実施。" },
  { id: 430, companyName: "コーポレイトディレクション", testType: "独自形式", borderLevel: "A", description: "自社作成の適性検査を実施。" },
  { id: 431, companyName: "ドリームインキュベータ", testType: "SPI3", borderLevel: "B", description: "SPI3（テストセンターまたはWEBテスティング）を使用。" },
  { id: 429, companyName: "ZSアソシエイツ", testType: "独自形式", borderLevel: "B", description: "計数問題・英語Critical Reasoningを含む独自テストを実施。" },
  { id: 984, companyName: "YCP Solidiance", testType: "独自形式", borderLevel: "B", description: "自社作成の論理テストを実施。" },
  { id: 428, companyName: "L.E.K.コンサルティング", testType: "TG-WEB", borderLevel: "A", description: "TG-WEBを使用。年度によりGABの場合あり。" },
  { id: 427, companyName: "オリバーワイマン", testType: "玉手箱", borderLevel: "A", description: "玉手箱を使用。年度によりTG-WEBの場合あり。" },
];

function sqlEscape(s: string): string {
  return s.replace(/'/g, "''");
}

const lines = UPDATES.map(
  (u) =>
    `UPDATE company_borders SET test_type = '${sqlEscape(u.testType)}', border_level = '${u.borderLevel}', description = '${sqlEscape(
      u.description
    )}' WHERE id = ${u.id} AND company_name = '${sqlEscape(u.companyName)}';`
);

writeFileSync("scripts/strategy-consulting-borders-update.sql", lines.join("\n") + "\n", "utf8");
console.log(`SQL生成完了: scripts/strategy-consulting-borders-update.sql (${lines.length}件)`);
