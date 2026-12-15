import type { Metadata } from "next";
import { AboutHero, AboutProduction, AboutSequence, AboutTeam } from "@/components/about/AboutSections";
import { AboutMotion } from "@/components/about-v2/AboutMotion";
import "./motion.css";

/** 검수용 시안 — 검색에 노출하지 않는다 */
export const metadata: Metadata = { title: "ALT Experience — MediaALT", robots: { index: false, follow: false } };

/** About(ALT Experience)과 같은 화면 + premotio.com 모션 느낌(components/about-v2/AboutMotion) */
export default function AboutV2() {
  return (
    <AboutMotion>
      <AboutHero />
      <AboutProduction />
      <AboutSequence />
      <AboutTeam />
    </AboutMotion>
  );
}
