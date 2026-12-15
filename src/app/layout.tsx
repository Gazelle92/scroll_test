import type { Metadata, Viewport } from "next";
import { SmoothScroll } from "@/components/motion/SmoothScroll";
import { Gnb } from "@/components/layout/Gnb";
import { Footer } from "@/components/layout/Footer";
import { Cursor } from "@/components/cursor/Cursor";
import { OverlayScrollbar } from "@/components/layout/OverlayScrollbar";
import Script from "next/script";
import { Reveal } from "@/components/motion/Reveal";
import { REVEAL_BOOT } from "@/lib/reveal";
import { astaSans } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: "MediaALT",
  description: "Beyond Results, into Experience. — 미디어알트 영상·미디어 콘텐츠 제작",
};

export const viewport: Viewport = {
  themeColor: "#000000",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // reveal-on 클래스는 첫 그림 전 스크립트가 붙인다(서버 HTML과 다를 수 있음)
    <html lang="ko" className={astaSans.variable} suppressHydrationWarning>
      <body>
        <Script id="reveal-boot" strategy="beforeInteractive">
          {REVEAL_BOOT}
        </Script>
        <SmoothScroll>
          <Gnb />
          {/* 본문은 푸터 위를 덮고 올라가며 푸터를 드러낸다(이불 걷히듯, Footer sticky) */}
          <main className="relative z-10 bg-bg">{children}</main>
          <Footer />
          <OverlayScrollbar />
          <Reveal />
        </SmoothScroll>
        <Cursor />
      </body>
    </html>
  );
}
