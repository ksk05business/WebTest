import { TEST_GUIDES } from "@/src/data/testGuides";
import { getAllBlogPosts } from "@/src/lib/blog";
import { SITE_NAME, SITE_URL } from "@/src/lib/site";

// 静的サイト出力（output: "export"）ではビルド時に一度だけ生成されるため force-static を明示する。
export const dynamic = "force-static";

// AI検索・回答エンジン向けにサイトの概要と主要ページを伝える llms.txt。
// ブログ記事はビルド時に公開済みのものだけを列挙する（予約公開の記事は日付が来るまで出ない）。
export function GET() {
  const testLines = TEST_GUIDES.map((g) => `- [${g.title}](${SITE_URL}/test/${g.slug})`);
  const blogLines = getAllBlogPosts().map(
    (p) => `- [${p.title}](${SITE_URL}/blog/${p.slug}): ${p.description}`,
  );

  const body = [
    `# ${SITE_NAME}`,
    "",
    "> 就活のWebテスト（SPI・玉手箱・TG-WEB・GAB・CAB・SCOA）を完全無料で対策できるサービスです。本番に近いオンライン模試と、忘却曲線にもとづく自動復習機能を提供します。",
    "",
    "## 主要ページ",
    `- [トップページ](${SITE_URL}/): サービス概要とよくある質問`,
    `- [テスト種類別の対策](${SITE_URL}/test): 各Webテストの特徴と対策`,
    `- [対策ガイド](${SITE_URL}/guide): 科目・単元ごとの解説`,
    `- [Webテスト対策ブログ](${SITE_URL}/blog): 受検方式の違い・勉強時間・単元別の解き方`,
    "",
    "## テスト種類別の対策",
    ...testLines,
    "",
    "## ブログ記事",
    ...blogLines,
    "",
  ].join("\n");

  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
