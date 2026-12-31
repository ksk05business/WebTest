import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import matter from "gray-matter";

// SEOブログ（/blog）の記事本体。content/blog/配下の.mdxファイル1本=1記事として管理する。
// 既存の/guide（TSデータ配列で管理）とは異なり、本文にReactコンポーネント（<CallToActionCTA/>等）を
// 直接埋め込みたいという要件のため、実ファイルのMDX+フロントマター方式を採用している。
const BLOG_DIR = path.join(process.cwd(), "content", "blog");

export type BlogFaqItem = { q: string; a: string };

export type BlogFrontmatter = {
  title: string;
  description: string;
  date: string;
  tags: string[];
  draft?: boolean;
  // 記事末尾の「よくある質問」セクション用。指定するとFAQPageのJSON-LDが自動付与され、
  // Google検索のリッチリザルトとAI回答エンジン双方からの引用可能性が上がる（GEO/AIO/LLMO対策）。
  // MDX本文側にも同じ内容を見出しとして書くこと（構造化データと表示内容を一致させる）。
  faq?: BlogFaqItem[];
};

export type BlogPost = BlogFrontmatter & {
  slug: string;
  content: string;
};

function getAllSlugsFromDisk(): string[] {
  return readdirSync(BLOG_DIR)
    .filter((f) => f.endsWith(".mdx"))
    .map((f) => f.replace(/\.mdx$/, ""));
}

// 記事の公開/非公開/予約公開は、次の2条件のANDで判定する。
//   1. draftフラグがtrueでないこと（管理画面のトグルで即座に公開/非公開を切り替えられる）
//   2. dateがビルド時点の現在時刻以前であること（管理画面で日時指定して「予約公開」できる）
// draft: falseでもdateが未来なら「予約公開」として一覧・詳細・sitemap・マイページの
// おすすめ記事枠のいずれにも出力しない。このプロジェクトは`output: "export"`の静的サイトのため、
// 実際にこの判定が効くのは「dateを過ぎたあとに何らかのビルド・デプロイが走ったタイミング」に
// なる点に注意（予約日時ちょうどに自動で切り替わるわけではない）。
function isPublished(draft: boolean | undefined, date: string): boolean {
  if (draft === true) return false;
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return true;
  return d.getTime() <= Date.now();
}

// generateStaticParams等で使う。非公開・予約公開中（未来日付）の記事のスラッグは除外し、
// 該当ページ自体が静的サイトに生成されないようにする。
export function getAllBlogSlugs(): string[] {
  return getAllSlugsFromDisk().filter((slug) => {
    const filePath = path.join(BLOG_DIR, `${slug}.mdx`);
    try {
      const raw = readFileSync(filePath, "utf-8");
      const { data } = matter(raw);
      return isPublished(data.draft, data.date);
    } catch {
      return false;
    }
  });
}

export function getBlogPost(slug: string): BlogPost | null {
  const filePath = path.join(BLOG_DIR, `${slug}.mdx`);
  try {
    const raw = readFileSync(filePath, "utf-8");
    const { data, content } = matter(raw);
    if (!isPublished(data.draft, data.date)) return null;
    return {
      slug,
      title: data.title,
      description: data.description,
      date: data.date,
      tags: data.tags ?? [],
      draft: data.draft === true,
      faq: data.faq ?? undefined,
      content,
    };
  } catch {
    return null;
  }
}

// フロントマターのdateは"2026-09-09"のような日付のみ、"2026-09-11T17:00:00+09:00"のような
// 日時+タイムゾーン付きの両方を許容する（後者はJSON-LDのdatePublishedに正確な時刻を渡すため）。
// 表示用には人間が読みやすい日本語形式（例: 2026年9月11日）に変換する。
export function formatBlogDate(date: string): string {
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return date;
  return new Intl.DateTimeFormat("ja-JP", { year: "numeric", month: "long", day: "numeric" }).format(d);
}

export function getAllBlogPosts(): BlogPost[] {
  return getAllBlogSlugs()
    .map((slug) => getBlogPost(slug))
    .filter((post): post is BlogPost => post !== null)
    .sort((a, b) => (a.date < b.date ? 1 : -1));
}

// 記事下部の「関連記事」用。同じタグを多く共有する記事ほど上位に来るようスコアリングする。
// ただしタグだけで選ぶと、新しい記事や汎用タグの多い記事にリンクが集中し、どこからもリンクされない記事
// （内部リンクがゼロの孤立ページ）が大量に出て、検索エンジンにインデックスされにくくなる。
// そのため、すでに多くリンクされている記事にはペナルティを付け、全記事が最低1回は関連記事に
// 載るようリンクを分散させる（ビルド時に全記事分を一度だけ計算して使い回す）。
const RELATED_LIMIT = 4;
const RELATED_INBOUND_PENALTY = 3;
const TAG_SCORE = 10;

let relatedMapCache: Map<string, string[]> | null = null;

function buildRelatedMap(): Map<string, string[]> {
  const posts = getAllBlogPosts();
  const inbound = new Map<string, number>(posts.map((p) => [p.slug, 0]));
  const result = new Map<string, string[]>();

  // 並び順をslug順に固定し、ビルドごとに結果が変わらないようにする。
  const ordered = [...posts].sort((a, b) => (a.slug < b.slug ? -1 : 1));
  for (const post of ordered) {
    const tagSet = new Set(post.tags);
    const picked = posts
      .filter((other) => other.slug !== post.slug)
      .map((other) => ({
        other,
        score:
          other.tags.filter((t) => tagSet.has(t)).length * TAG_SCORE -
          (inbound.get(other.slug) ?? 0) * RELATED_INBOUND_PENALTY,
      }))
      .sort((a, b) => b.score - a.score || (a.other.date < b.other.date ? 1 : -1) || (a.other.slug < b.other.slug ? -1 : 1))
      .slice(0, RELATED_LIMIT)
      .map(({ other }) => other.slug);
    result.set(post.slug, picked);
    for (const slug of picked) inbound.set(slug, (inbound.get(slug) ?? 0) + 1);
  }
  return result;
}

// 該当が無い場合は空配列を返す（呼び出し側でセクション自体を隠す）。
export function getRelatedPosts(currentSlug: string, _tags?: string[], limit = RELATED_LIMIT): BlogPost[] {
  relatedMapCache ??= buildRelatedMap();
  return (relatedMapCache.get(currentSlug) ?? [])
    .slice(0, limit)
    .map((slug) => getBlogPost(slug))
    .filter((post): post is BlogPost => post !== null);
}
