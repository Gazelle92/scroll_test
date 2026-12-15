"use client";

import { byLine, gsap, homeParts, lineHidden, lineShown, maskWords, rollLink } from "./kit";
import { HomeBody } from "./HomeBody";
import { VariantShell, type VariantSetup } from "./VariantShell";
import { tileFlip } from "./reelFx";

/**
 * /7 — format.obys.agency(Obys) 모션. 화면 배치는 Home과 같다(HomeSections 그대로), 모션만 다르다.
 * - 섹션 쌓기: 히어로 다음 섹션들이 화면에 들어오며 12vh 아래에서 올라와 자리 잡는다(스크롤에 묶임, scrub 1)
 *   — 카드가 아래에서 올라와 앞 카드 위로 겹쳐 쌓이는 Format 느낌. Showreel은 더 크게(28vh) 올라오며 살짝 앞으로 기울었다 펴진다
 * - 글: 줄 마스크 업(0.9초 expo.out, 줄 간격 0.06초) — 짧고 빠르게
 * - Services 목록: 목록 칸 안에서 항목들이 아래에서 위로 굴러 올라와 멈춘다(Format 세로 단어 티커)
 * - 링크: 글자 굴리기
 */
const setup: VariantSetup = ({ root, undo, fx }) => {
  const p = homeParts(root);
  const play = (trigger: Element | null, tween: gsap.core.Tween | gsap.core.Timeline, start = "top 88%") =>
    trigger && gsap.timeline({ scrollTrigger: { trigger, start, toggleActions: "play none none reset" } }).add(tween);
  const lines = (el: HTMLElement | null) => {
    if (!el) return;
    const rows = byLine(maskWords(el, undo));
    gsap.set(rows.flat(), { yPercent: 130, skewY: 8, transformOrigin: "0% 100%" });
    const tl = gsap.timeline();
    rows.forEach((row, i) => tl.to(row, { yPercent: 0, skewY: 0, duration: 0.9, ease: "expo.out" }, i * 0.08));
    play(el, tl);
  };

  // 섹션 쌓기
  p.sections.forEach((sec) => {
    if (sec === p.reelSection) return;
    gsap.fromTo(sec, { y: "26vh" }, { y: 0, ease: "none", scrollTrigger: { trigger: sec, start: "top bottom", end: "top 55%", scrub: 1 } });
  });
  if (p.reel) {
    gsap.set(p.reel.parentElement, { perspective: 1400 });
    gsap.fromTo(
      p.reel,
      { y: "50vh", rotateX: 35, scale: 0.8, transformOrigin: "50% 100%" },
      { y: 0, rotateX: 0, scale: 1, ease: "power1.out", scrollTrigger: { trigger: p.reel, start: "top bottom", end: "top 25%", scrub: 1 } },
    );
  }

  // 글 줄 마스크
  lines(p.aboutLabel);
  if (p.aboutLines.length) {
    gsap.set(p.aboutLines, lineHidden);
    play(p.aboutLines[0], gsap.to(p.aboutLines, { ...lineShown, duration: 0.9, ease: "expo.out", stagger: 0.08 }));
  }
  if (p.aboutBody) {
    p.aboutBody.querySelectorAll<HTMLElement>("p").forEach((para) => lines(para));
    lines(p.aboutBody.querySelector<HTMLElement>("a"));
  }
  lines(p.reelLabel);
  lines(p.servicesLabel);
  lines(p.servicesTitle);
  lines(p.partnersLabel);

  // Services 목록 티커 — 목록 칸 밖(아래)은 잘라 보이지 않게 하고, 항목들이 칸 높이만큼 아래에서 굴러 올라온다
  p.servicesLists.forEach((ul) => {
    const items = Array.from(ul.children) as HTMLElement[];
    // 아래 변만 자른다(첫 항목 cap-top 글자 윗부분이 잘리지 않게)
    ul.style.clipPath = "inset(-1em -1em 0 -1em)";
    undo(() => (ul.style.clipPath = ""));
    gsap.set(items, { y: () => ul.offsetHeight * 1.6 });
    play(ul, gsap.to(items, { y: 0, duration: 1.4, ease: "expo.out", stagger: 0.08 }));
  });

  // Partners 줄
  if (p.partnersBox) {
    const rows = Array.from(p.partnersBox.children);
    gsap.set(rows, { yPercent: 100, opacity: 0 });
    play(p.partnersBox, gsap.to(rows, { yPercent: 0, opacity: 1, duration: 1, ease: "expo.out", stagger: 0.1 }));
  }

  // 쇼릴 화려한 효과(reelFx)
  if (p.reel && !fx) tileFlip(p.reel, undo);

  p.links.forEach((a) => rollLink(a, undo));
};

export function VFormat() {
  return (
    <VariantShell id="7" setup={setup} lerp={0.09}>
      <HomeBody />
    </VariantShell>
  );
}
