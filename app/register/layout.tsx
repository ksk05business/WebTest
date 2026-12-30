import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "無料会員登録",
  description: "Webテストナビに無料で登録。SPI・玉手箱・TG-WEBなどの模試と、忘却曲線にもとづく自動復習機能がすべて無料で使えます。",
  alternates: { canonical: "/register" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
