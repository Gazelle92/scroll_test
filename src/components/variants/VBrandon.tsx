"use client";

import { gsap, homeParts, lineHidden, lineShown, rollLink } from "./kit";
import { HomeBody } from "./HomeBody";
import { VariantShell, type VariantSetup } from "./VariantShell";
import { lightLeak } from "./reelFx";

/**
 * /8 — brandonyasin.com 모션. 화면 배치는 Home과 같다(HomeSections 그대로), 모션만 다르다.
 * 이미지가 주인공, 글은 조용히 — 포트폴리오 갤러리 인트로처럼.
 * - Showreel: 상자가 아래 변에서부터 위로 열리고(클립 와이프), 안쪽 영상은 1.3배에서 천천히 1배로 줄며 자리 잡는다
 *   (1.5초 expo.inOut / 2초 expo.out — Brandon Yasin 이미지 카드가 아래부터 열리는 인트로)
 * - 글 덩어리: 24px 아래에서 0.7초 power2.out으로 짧게 떠오른다(덩어리마다 0.06초)
 * - About 헤드라인: 줄마다 마스크 업(1초 expo.out)
 * - Services 목록·파트너 줄: 차례로 떠오른다
 */
const setup: VariantSetup = ({ root, undo, fx }) => {
  const p = homeParts(root);
  const play = (trigger: Element | null, tween: gsap.core.Tween | gsap.core.Timeline, start = "top 88%") =>
    trigger && gsap.timeline({ scrollTrigger: { trigger, start, toggleActions: "play none none reset" } }).add(tween);
  const soft = (els: (Element | null)[], trigger: Element | null, stagger = 0.06) => {
    const list = els.filter(Boolean) as Element[];
    if (!list.length) return;
    gsap.set(list, { y: 70, opacity: 0, filter: "blur(12px)" });
    play(trigger, gsap.to(list, { y: 0, opacity: 1, filter: "blur(0px)", duration: 0.9, ease: "expo.out", stagger, clearProps: "filter" }));
  };

  // About
  soft([p.aboutLabel], p.aboutLabel);
  if (p.aboutLines.length) {
    gsap.set(p.aboutLines, lineHidden);
    play(p.aboutLines[0], gsap.to(p.aboutLines, { ...lineShown, duration: 1, ease: "expo.out", stagger: 0.1 }));
  }
  if (p.aboutBody) soft(Array.from(p.aboutBody.children), p.aboutBody);

  // Showreel — 아래부터 열리는 이미지 카드
  soft([p.reelLabel], p.reelLabel);
  if (p.reel) {
    gsap.set(p.reel, { clipPath: "inset(100% 0% 0% 0%)" });
    const tl = gsap.timeline();
    tl.to(p.reel, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.5, ease: "expo.inOut" }, 0);
    if (p.reelVideo) tl.fromTo(p.reelVideo, { scale: 1.8, rotate: 4 }, { scale: 1, rotate: 0, duration: 2, ease: "expo.out" }, 0.1);
    play(p.reel, tl, "top 80%");
  }

  // Services
  soft([p.servicesLabel, p.servicesTitle], p.servicesTitle);
  p.servicesLists.forEach((ul) => soft(Array.from(ul.children), ul, 0.05));

  // Partners
  soft([p.partnersLabel], p.partnersLabel);
  if (p.partnersBox) soft(Array.from(p.partnersBox.children), p.partnersBox, 0.12);

  // 쇼릴 화려한 효과(reelFx)
  if (p.reel && !fx) lightLeak(p.reel, undo);

  p.links.forEach((a) => rollLink(a, undo));
};

export function VBrandon() {
  return (
    <VariantShell id="8" setup={setup} lerp={0.085}>
      <HomeBody />
    </VariantShell>
  );
}
