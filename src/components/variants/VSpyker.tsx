"use client";

import { HomeBody } from "./HomeBody";
import { chars, gsap, homeParts, lineHidden, lineShown, rollLink } from "./kit";
import { VariantShell, type VariantSetup } from "./VariantShell";
import { glareTilt } from "./reelFx";

/**
 * /2 — spykercars.com 모션. 화면 배치는 Home과 같다(HomeSections 그대로), 모션만 다르다.
 * - About 헤드라인: 줄마다 아래 변에서 열리며 미끄러져 올라온다(1.1초 expo.out, 줄 간격 0.12초)
 * - Specialize in: 글자마다 자기 칸 아래(마스크)에서 올라온다 — 1.1초 expo.out, 글자 간격 0.022초(Spyker text-reveal-char)
 * - 라벨·본문·목록·파트너: 24px 아래에서 0.9초 expo.out으로 떠오르며 나타난다(항목마다 0.07초)
 * - Showreel: 같은 자리·크기에서 양옆이 좁게 잘린 둥근 창 → 전체로 열리고, 안쪽 영상은 1.2 → 1배로 줄며 살짝 패럴럭스
 *   (Spyker 풀블리드 ↔ 인셋 영상). scrub 1 — 스크롤을 1초 늦게 따라가 미끄러진다
 * - 링크(ALT Experience·View All Work): 마우스를 올리면 글자가 위로 빠지고 같은 글자가 아래에서 올라온다(Spyker 버튼)
 * 위로 되돌아가 시작선 아래로 내려가면 숨김으로 되돌려, 다시 내려올 때 또 재생한다.
 */
const setup: VariantSetup = ({ root, undo, fx }) => {
  const p = homeParts(root);
  const play = (trigger: Element | null, tween: gsap.core.Tween, start = "top 88%") =>
    trigger && gsap.timeline({ scrollTrigger: { trigger, start, toggleActions: "play none none reset" } }).add(tween);
  const up = (els: (Element | null)[], trigger: Element | null, stagger = 0.07) => {
    const list = els.filter(Boolean) as Element[];
    if (!list.length) return;
    gsap.set(list, { y: 60, skewY: 4, opacity: 0, transformOrigin: "0% 100%" });
    play(trigger, gsap.to(list, { y: 0, skewY: 0, opacity: 1, duration: 0.9, ease: "expo.out", stagger }));
  };

  // About
  up([p.aboutLabel], p.aboutLabel);
  if (p.aboutLines.length) {
    gsap.set(p.aboutLines, lineHidden);
    play(p.aboutLines[0], gsap.to(p.aboutLines, { ...lineShown, duration: 1.1, ease: "expo.out", stagger: 0.14 }));
  }
  if (p.aboutBody) up(Array.from(p.aboutBody.children), p.aboutBody, 0.08);

  // Showreel
  up([p.reelLabel], p.reelLabel);
  if (p.reel) {
    const tl = gsap.timeline({ scrollTrigger: { trigger: p.reel, start: "top 95%", end: "top 20%", scrub: 1 } });
    tl.fromTo(p.reel, { clipPath: "inset(8% 32% 8% 32% round 40px)" }, { clipPath: "inset(0% 0% 0% 0% round 0px)", ease: "power2.out" }, 0);
    if (p.reelVideo) {
      tl.fromTo(p.reelVideo, { scale: 1.5 }, { scale: 1, ease: "power2.out" }, 0);
      gsap.fromTo(p.reelVideo, { yPercent: 0 }, { yPercent: -12, ease: "none", scrollTrigger: { trigger: p.reel, start: "top 20%", end: "bottom top", scrub: true } });
    }
  }

  // Services
  up([p.servicesLabel], p.servicesLabel);
  if (p.servicesTitle) {
    const moves = chars(p.servicesTitle, undo, true).map((c) => c.move);
    gsap.set(moves, { yPercent: 120, rotate: 12, transformOrigin: "0% 100%" });
    play(p.servicesTitle, gsap.to(moves, { yPercent: 0, rotate: 0, duration: 1.1, ease: "expo.out", stagger: 0.03 }));
  }
  p.servicesLists.forEach((ul) => up(Array.from(ul.children), ul));

  // Partners
  up([p.partnersLabel], p.partnersLabel);
  if (p.partnersBox) up(Array.from(p.partnersBox.children), p.partnersBox, 0.12);

  // 쇼릴 화려한 효과(reelFx)
  if (p.reel && !fx) glareTilt(p.reel, undo);

  p.links.forEach((a) => rollLink(a, undo));
};

export function VSpyker() {
  return (
    <VariantShell id="2" setup={setup} lerp={0.085}>
      <HomeBody />
    </VariantShell>
  );
}
