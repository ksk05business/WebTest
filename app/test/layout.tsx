import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Webテスト種類別の対策一覧｜SPI・玉手箱・TG-WEB・GAB・CAB・SCOA",
  description: "SPI・玉手箱・TG-WEB・GAB・CAB・SCOAの出題形式と対策ポイントを種類別に整理。気になるテストを選んで、無料の模試で練習できます。",
  alternates: { canonical: "/test" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
