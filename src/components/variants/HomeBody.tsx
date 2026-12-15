import { Hero } from "@/components/home/Hero";
import type { IntroStyle } from "@/components/home/introStyles";
import { HomeAbout, HomePartners, HomeServices, HomeShowreel } from "@/components/home/HomeSections";

/**
 * 모션 시안 공통 화면 — Home과 똑같은 배치(HomeSections 그대로). 사이트 안에서 옮겨 오면 로딩 인트로는 건너뛴다.
 * intro: 인트로 스타일 기본값(1 기존 · 2 Paper · 3 Wave · 4 Deal · 5 Flutter · 6 Scatter, introStyles.ts) — 주소 ?intro=로 바꿔 볼 수 있다.
 * 시안 /2 ~ /8은 2(Paper), /1(지금 Home 그대로)은 1
 */
export function HomeBody({ intro = 2 }: { intro?: IntroStyle }) {
  return (
    <>
      <Hero skipIntroOnNav introStyle={intro} />
      <HomeAbout />
      <HomeShowreel />
      <HomeServices />
      <HomePartners />
      <div aria-hidden className="h-footer-gap" />
    </>
  );
}
