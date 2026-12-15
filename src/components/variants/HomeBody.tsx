import { Hero } from "@/components/home/Hero";
import { HomeAbout, HomePartners, HomeServices, HomeShowreel } from "@/components/home/HomeSections";

/** 모션 시안 공통 화면 — Home과 똑같은 배치(HomeSections 그대로). 사이트 안에서 옮겨 오면 로딩 인트로는 건너뛴다 */
export function HomeBody() {
  return (
    <>
      <Hero skipIntroOnNav />
      <HomeAbout />
      <HomeShowreel />
      <HomeServices />
      <HomePartners />
      <div aria-hidden className="h-footer-gap" />
    </>
  );
}
