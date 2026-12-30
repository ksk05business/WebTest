import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "パスワード再設定",
  alternates: { canonical: "/forgot-password" },
  robots: { index: false, follow: false },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
