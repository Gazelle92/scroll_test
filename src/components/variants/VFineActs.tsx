"use client";

import { chars, gsap, homeParts, maskWords, rollLink } from "./kit";
import { HomeBody } from "./HomeBody";
import { VariantShell, type VariantSetup } from "./VariantShell";
import { colorWipe } from "./reelFx";

/**
 * /6 — fineacts.co 모션. 화면 배치는 Home과 같다(HomeSections 그대로), 모션만 다르다.
 * 밝고 통통 튀는 느낌 — 아래에서 올라오되 살짝 기울어진 채 튀어 올라 제자리에 앉는다(back.out).
 * - 큰 제목: About 헤드라인은 줄마다, Specialize in은 글자마다 아래에서 기울어진 채(7도) 튀어 오른다(Fine Acts 로고 글자)
 * - 본문: 단어마다 0.8em 아래에서 살짝 기울어진 채 차례로 올라온다(0.025초 간격)
 * - 목록(Services·파트너 줄): 줄이 하나씩 올라온다(Fine Acts 작업 목록)
 * - Showreel: 다음 패널이 올라와 덮듯 아래에서 140px 올라오며 0.9 → 1배(스크롤에 묶임, Fine Acts 색 패널)
 */
const POP = "back.out(2.4)";

const setup: VariantSetup = ({ root, undo, fx }) => {
  const p = homeParts(root);
  const play = (trigger: Element | null, tween: gsap.core.Tween | gsap.core.Timeline, start = "top 88%") =>
    trigger && gsap.timeline({ scrollTrigger: { trigger, start, toggleActions: "play none none reset" } }).add(tween);

  /** 단어마다 튀어 오름 */
  const popWords = (el: HTMLElement | null, delay = 0) => {
    if (!el) return;
    const ws = maskWords(el, undo);
    ws.forEach(({ box }) => (box.style.clipPath = "none"));
    const moves = ws.map((w) => w.move);
    gsap.set(moves, { y: "1.4em", rotate: 14, opacity: 0, transformOrigin: "0% 100%" });
    play(el, gsap.to(moves, { y: 0, rotate: 0, opacity: 1, duration: 0.9, ease: POP, stagger: 0.025, delay }));
  };
  /** 항목(줄)마다 올라옴 */
  const rows = (items: Element[], trigger: Element | null, gap = 0.08) => {
    if (!items.length) return;
    gsap.set(items, { y: 90, rotate: 4, opacity: 0, transformOrigin: "0% 100%" });
    play(trigger, gsap.to(items, { y: 0, rotate: 0, opacity: 1, duration: 0.9, ease: POP, stagger: gap }));
  };

  // About
  popWords(p.aboutLabel);
  if (p.aboutLines.length) {
    gsap.set(p.aboutLines, { yPercent: 110, rotate: 6, opacity: 0, transformOrigin: "0% 100%" });
    play(p.aboutLines[0], gsap.to(p.aboutLines, { yPercent: 0, rotate: 0, opacity: 1, duration: 1, ease: POP, stagger: 0.12 }));
  }
  if (p.aboutBody) {
    Array.from(p.aboutBody.querySelectorAll<HTMLElement>("p")).forEach((para, i) => popWords(para, i * 0.2));
    const link = p.aboutBody.querySelector("a");
    if (link) rows([link], link);
  }

  // Showreel — 아래에서 올라와 덮는 패널
  popWords(p.reelLabel);
  if (p.reel) {
    gsap.fromTo(
      p.reel,
      { y: 320, scale: 0.78, rotate: -3, borderRadius: 48 },
      { y: 0, scale: 1, rotate: 0, borderRadius: 0, ease: "power2.out", scrollTrigger: { trigger: p.reel, start: "top bottom", end: "top 30%", scrub: 0.8 } },
    );
  }

  // Services
  popWords(p.servicesLabel);
  if (p.servicesTitle) {
    const moves = chars(p.servicesTitle, undo).map((c) => c.move);
    gsap.set(moves, { yPercent: 140, rotate: 28, scale: 0.5, opacity: 0, transformOrigin: "50% 100%" });
    play(p.servicesTitle, gsap.to(moves, { yPercent: 0, rotate: 0, scale: 1, opacity: 1, duration: 0.9, ease: POP, stagger: 0.035 }));
  }
  p.servicesLists.forEach((ul) => rows(Array.from(ul.children), ul));

  // Partners
  popWords(p.partnersLabel);
  if (p.partnersBox) rows(Array.from(p.partnersBox.children), p.partnersBox, 0.15);

  // 쇼릴 화려한 효과(reelFx)
  if (p.reel && !fx) colorWipe(p.reel, undo);

  p.links.forEach((a) => rollLink(a, undo));
};

export function VFineActs() {
  return (
    <VariantShell id="6" setup={setup} lerp={0.1}>
      <HomeBody />
    </VariantShell>
  );
}
