import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "企業向け｜スカウト機能のご利用申し込み",
  description: "就活生へのスカウト機能をご利用いただくための、企業向けお申し込みページです。",
  alternates: { canonical: "/company/apply" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
