import type { Metadata } from "next";
import { Hero } from "@/components/home/Hero";
import { HomeAbout, HomePartners, HomeServices, HomeShowreel } from "@/components/home/HomeSections";
import { MotionV2 } from "@/components/home-v2/MotionV2";
import "./motion.css";

/** 검수용 시안 — 검색에 노출하지 않는다 */
export const metadata: Metadata = { robots: { index: false, follow: false } };

/** Home과 같은 화면 + 메뉴·큰 제목·Showreel만 premotio.com 모션 느낌(components/home-v2/MotionV2) */
export default function HomeV2() {
  return (
    <MotionV2>
      <Hero />
      <HomeAbout />
      <HomeShowreel />
      <HomeServices />
      <HomePartners />
      <div aria-hidden className="h-footer-gap" />
    </MotionV2>
  );
}
