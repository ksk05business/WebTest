import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "ログイン",
  description: "Webテストナビにログインして、模試・復習・成績の確認ができます。",
  alternates: { canonical: "/login" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
