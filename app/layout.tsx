import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { GoogleAnalytics } from "@next/third-parties/google";
import "./globals.css";
import { Footer } from "@/src/components/Footer";
import {
  SITE_DESCRIPTION,
  SITE_KEYWORDS,
  SITE_NAME,
  SITE_OGP_IMAGE,
  SITE_TITLE,
  SITE_URL,
} from "@/src/lib/site";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_TITLE,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  keywords: SITE_KEYWORDS,
  alternates: {
    canonical: "/",
  },
  icons: {
    icon: "/icon.svg",
  },
  appleWebApp: {
    title: SITE_NAME,
  },
  verification: {
    google: "7TvvUNJL8RKelS2kkKt8tWp_iN5YPyYEW4kZAo8lx98",
  },
  openGraph: {
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    siteName: SITE_NAME,
    url: SITE_URL,
    images: [{ url: SITE_OGP_IMAGE, width: 1200, height: 630, alt: SITE_NAME }],
    locale: "ja_JP",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [SITE_OGP_IMAGE],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="ja"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {children}
        <Footer />
        {/* 運営者の閲覧をGAから除外する目印。`?internal=1` を一度開くとそのブラウザに保存され、`?internal=0` で解除。GA側のデータフィルタ(traffic_type=internal)で除外する */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var m=location.search.match(/[?&]internal=([01])/);if(m){if(m[1]==="1"){localStorage.setItem("internalTraffic","1")}else{localStorage.removeItem("internalTraffic")}}if(localStorage.getItem("internalTraffic")==="1"){window.dataLayer=window.dataLayer||[];window.dataLayer.push(function(){return arguments}("set",{traffic_type:"internal"}))}}catch(e){}`,
          }}
        />
        <GoogleAnalytics gaId="G-7XKL85P358" />
      </body>
    </html>
  );
}
