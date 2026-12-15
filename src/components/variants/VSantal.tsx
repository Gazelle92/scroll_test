"use client";

import { byLine, gsap, homeParts, lineHidden, lineShown, maskWords, rollLink } from "./kit";
import { HomeBody } from "./HomeBody";
import { VariantShell, type VariantSetup } from "./VariantShell";
import { blinds } from "./reelFx";

/**
 * /5 — santalarch.com 모션. 화면 배치는 Home과 같다(HomeSections 그대로), 모션만 다르다.
 * 건축 사무소 사이트답게 조용하고 반듯하게 — 모든 글이 줄 단위 마스크 안에서 아래에서 올라온다(Santal line-mask).
 * - 글 덩어리(라벨·About 본문·Services 목록·파트너): 단어를 칸(잘라냄)에 넣고 같은 줄은 함께 105% 아래에서 올라온다
 *   — 1.2초 power4.out, 줄 간격 0.07초. 원래 줄바꿈 그대로
 * - About 헤드라인·Specialize in: 줄마다 같은 마스크 업(헤드라인은 그라데이션이 깨지지 않게 줄 통째로)
 * - Showreel: 80px 아래에서 1.6초 동안 천천히 떠오르며 나타난다
 * - 링크: 마우스를 올리면 글자가 위로 밀려 나가고 같은 글자가 아래에서 올라온다(Santal slide-up 버튼)
 */
const DUR = 1.2;
const EASE = "power4.out";
const LINE_GAP = 0.09;

const setup: VariantSetup = ({ root, undo, fx }) => {
  const p = homeParts(root);
  const play = (trigger: Element | null, tween: gsap.core.Tween | gsap.core.Timeline, start = "top 88%") =>
    trigger && gsap.timeline({ scrollTrigger: { trigger, start, toggleActions: "play none none reset" } }).add(tween);

  /** 글 덩어리 줄 마스크 업 */
  const lines = (el: HTMLElement | null, delay = 0) => {
    if (!el) return;
    const rows = byLine(maskWords(el, undo));
    const all = rows.flat();
    gsap.set(all, { yPercent: 130, skewY: 6, transformOrigin: "0% 100%" });
    const tl = gsap.timeline({ delay });
    rows.forEach((row, i) => tl.to(row, { yPercent: 0, skewY: 0, duration: DUR, ease: EASE }, i * LINE_GAP));
    play(el, tl);
  };

  // About
  lines(p.aboutLabel);
  if (p.aboutLines.length) {
    gsap.set(p.aboutLines, lineHidden);
    play(p.aboutLines[0], gsap.to(p.aboutLines, { ...lineShown, duration: DUR, ease: EASE, stagger: 0.1 }));
  }
  if (p.aboutBody) {
    Array.from(p.aboutBody.querySelectorAll<HTMLElement>("p")).forEach((para, i) => lines(para, i * 0.15));
    lines(p.aboutBody.querySelector<HTMLElement>("a"), 0.3);
  }

  // Showreel — 천천히 떠오름
  lines(p.reelLabel);
  if (p.reel) {
    gsap.set(p.reel, { y: 220, scale: 0.86, opacity: 0 });
    play(p.reel, gsap.to(p.reel, { y: 0, scale: 1, opacity: 1, duration: 1.6, ease: "expo.out" }), "top 95%");
  }

  // Services
  lines(p.servicesLabel);
  lines(p.servicesTitle);
  p.servicesLists.forEach((ul) => lines(ul));

  // Partners — 흐르는 두 줄도 줄 마스크로(줄마다 통째로)
  lines(p.partnersLabel);
  if (p.partnersBox) {
    const rows = Array.from(p.partnersBox.children) as HTMLElement[];
    rows.forEach((r) => (r.style.clipPath = "inset(-0.5em -100vw 0 -100vw)"));
    undo(() => rows.forEach((r) => (r.style.clipPath = "")));
    const inner = rows.map((r) => r.firstElementChild as HTMLElement).filter(Boolean);
    const wraps = inner.map((el) => {
      // 흐르는 트랙(CSS transform 애니메이션)과 겹치지 않게 감싸개를 움직인다
      const w = document.createElement("div");
      el.replaceWith(w);
      w.append(el);
      return w;
    });
    undo(() => wraps.forEach((w) => w.replaceWith(w.firstElementChild!)));
    gsap.set(wraps, { yPercent: 130 });
    play(p.partnersBox, gsap.to(wraps, { yPercent: 0, duration: DUR, ease: EASE, stagger: LINE_GAP * 2 }));
  }

  // 쇼릴 화려한 효과(reelFx)
  if (p.reel && !fx) blinds(p.reel, undo);

  p.links.forEach((a) => rollLink(a, undo));
};

export function VSantal() {
  return (
    <VariantShell id="5" setup={setup} lerp={0.08}>
      <HomeBody />
    </VariantShell>
  );
}
