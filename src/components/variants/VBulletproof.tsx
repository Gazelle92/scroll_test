"use client";

import { HomeBody } from "./HomeBody";
import { homeHeroImages } from "@/data/home";
import { chars, gsap, homeParts, lineHidden, lineShown, rollLink, ScrollTrigger, velocity } from "./kit";
import { VariantShell, type VariantSetup } from "./VariantShell";
import { glitchBurst } from "./reelFx";

/**
 * /3 — wearebulletproof.com 모션. 화면 배치는 Home과 같다(HomeSections 그대로), 모션만 다르다.
 * - 히어로 커튼: 스크롤하면 히어로가 절반 빠르기로 뒤에 남아 어두워지고, 다음 섹션들이 그 위를 덮으며 올라온다
 * - About 헤드라인: 줄마다 빠르게(0.9초 power4.out, 0.08초 간격) 마스크 아래에서 올라온다. 본문은 짧게 떠오른다
 * - Showreel: 같은 자리의 가운데 작은 창에서 작업 이미지가 0.15초마다 컷으로 바뀌다가(Bulletproof 인트로 플리커),
 *   스크롤하면 창이 상자 전체로 열리며 플리커가 멈추고 쇼릴이 드러난다
 * - Services: 두 목록에서 화면 가운데 높이에 온 줄만 진하고 나머지는 흐리다(Bulletproof 작업 목록 스포트라이트)
 * - Partners: 흐르는 두 줄이 스크롤 빠르기만큼 빨라지고, 스크롤 방향을 따라 방향이 바뀐다(ALWAYS MAKING HEADLINES 마키)
 */
const FLICKER = homeHeroImages.slice(0, 10).map((i) => i.src);

const setup: VariantSetup = ({ root, undo, frame, fx }) => {
  const p = homeParts(root);
  const play = (trigger: Element | null, tween: gsap.core.Tween, start = "top 85%") =>
    trigger && gsap.timeline({ scrollTrigger: { trigger, start, toggleActions: "play none none reset" } }).add(tween);
  const up = (els: (Element | null)[], trigger: Element | null, stagger = 0.06) => {
    const list = els.filter(Boolean) as Element[];
    if (!list.length) return;
    gsap.set(list, { y: 60, opacity: 0 });
    play(trigger, gsap.to(list, { y: 0, opacity: 1, duration: 0.8, ease: "expo.out", stagger }));
  };

  // 히어로 커튼 — 다음 섹션들이 히어로 위로 오도록 쌓는 순서·바탕만 준다(배치는 그대로)
  if (p.hero) {
    // 섹션은 화면보다 좁아(section-grid) 바탕을 양옆으로 넓혀 덮는다(그림자 + 양옆만 넓힌 잘라내기 — 배치는 그대로)
    gsap.set(p.sections, {
      position: "relative",
      zIndex: 1,
      backgroundColor: "var(--color-bg)",
      boxShadow: "0 0 0 100vw var(--color-bg)",
      clipPath: "inset(-1px -100vw)", // 위아래 1px 겹쳐 섹션 사이 이음선이 보이지 않게
    });
    const shade = document.createElement("div");
    shade.style.cssText = "position:absolute;inset:0;background:#000;opacity:0;pointer-events:none;z-index:5";
    p.hero.append(shade);
    undo(() => shade.remove());
    const scrollTrigger = { trigger: p.hero, start: "top top", end: "bottom top", scrub: true };
    gsap.to(p.hero, { yPercent: 50, scale: 0.86, ease: "none", scrollTrigger });
    gsap.to(shade, { opacity: 0.85, ease: "none", scrollTrigger });
  }

  // About
  up([p.aboutLabel], p.aboutLabel);
  if (p.aboutLines.length) {
    gsap.set(p.aboutLines, lineHidden);
    play(p.aboutLines[0], gsap.to(p.aboutLines, { ...lineShown, duration: 0.9, ease: "power4.out", stagger: 0.08 }));
  }
  if (p.aboutBody) up(Array.from(p.aboutBody.children), p.aboutBody);

  // Showreel — 가운데 창 플리커 → 열림
  up([p.reelLabel], p.reelLabel);
  if (p.reel) {
    const layer = document.createElement("div");
    layer.style.cssText = "position:absolute;inset:0;pointer-events:none;z-index:2";
    const imgs = FLICKER.map((src) => {
      const img = document.createElement("img");
      img.src = src;
      img.alt = "";
      img.style.cssText = "position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0";
      layer.append(img);
      return img;
    });
    p.reel.append(layer);
    undo(() => layer.remove());
    let i = 0;
    let timer = 0;
    const show = (n: number) => imgs.forEach((img, k) => (img.style.opacity = k === n ? "1" : "0"));
    const start = () => {
      if (timer) return;
      layer.style.opacity = "1";
      timer = window.setInterval(() => show((i = (i + 1) % imgs.length)), 150);
    };
    const stop = () => {
      window.clearInterval(timer);
      timer = 0;
    };
    show(0);
    undo(stop);
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: p.reel,
        start: "top 90%",
        end: "center 45%",
        scrub: 0.8,
        onEnter: start,
        onLeaveBack: stop,
        onUpdate: ({ progress }) => {
          // 반 넘게 열리면 플리커를 멈추고 이미지 층을 걷어 쇼릴을 보인다
          if (progress > 0.55) {
            stop();
            layer.style.opacity = "0";
          } else start();
        },
      },
    });
    tl.fromTo(p.reel, { clipPath: "inset(40% 45% 40% 45%)" }, { clipPath: "inset(0% 0% 0% 0%)", ease: "power3.inOut" });
  }

  // Services 스포트라이트
  up([p.servicesLabel], p.servicesLabel);
  if (p.servicesTitle) {
    const moves = chars(p.servicesTitle, undo, true).map((c) => c.move);
    gsap.set(moves, { yPercent: 130, skewY: 12, transformOrigin: "0% 100%" });
    play(p.servicesTitle, gsap.to(moves, { yPercent: 0, skewY: 0, duration: 0.9, ease: "power4.out", stagger: 0.022 }));
  }
  const items = p.servicesLists.flatMap((ul) => Array.from(ul.children) as HTMLElement[]).filter((li) => !li.querySelector("a"));
  if (items.length && p.services) {
    gsap.set(items, { opacity: 0.12 });
    let centers: number[] = [];
    const measure = () => {
      const sy = window.scrollY;
      centers = items.map((el) => {
        const r = el.getBoundingClientRect();
        return r.top + sy + r.height / 2;
      });
    };
    measure();
    ScrollTrigger.addEventListener("refresh", measure);
    undo(() => ScrollTrigger.removeEventListener("refresh", measure));
    const lit = items.map(() => false);
    frame((scroll) => {
      const mid = scroll + window.innerHeight / 2;
      const band = window.innerHeight * 0.07; // 가운데에서 이만큼 안이면 진하게
      items.forEach((el, k) => {
        const on = Math.abs(centers[k] - mid) < band;
        if (on === lit[k]) return;
        lit[k] = on;
        gsap.to(el, { opacity: on ? 1 : 0.12, x: on ? 32 : 0, scale: on ? 1.08 : 1, transformOrigin: "0% 50%", duration: 0.45, ease: "power3.out", overwrite: true });
      });
    });
  }

  // Partners — 스크롤 빠르기·방향을 따르는 마키(CSS 무한 흐름을 끄고 직접 움직인다)
  up([p.partnersLabel], p.partnersLabel);
  if (p.partnersBox) up(Array.from(p.partnersBox.children), p.partnersBox, 0.1);
  const v = velocity();
  const tracks = p.marquees.map((el, k) => ({ el, x: 0, dir: k % 2 ? 1 : -1 }));
  tracks.forEach(({ el }) => (el.style.animation = "none"));
  undo(() => tracks.forEach(({ el }) => ((el.style.animation = ""), (el.style.transform = ""))));
  let sign = 1;
  frame((scroll, dt) => {
    const speed = v(scroll, dt);
    if (Math.abs(speed) > 30) sign = Math.sign(speed);
    const boost = 1 + Math.min(6, Math.abs(speed) / 400);
    for (const t of tracks) {
      const half = t.el.scrollWidth / 2;
      if (!half) continue;
      t.x += t.dir * sign * 45 * boost * dt;
      t.x = ((t.x % half) - half) % half;
      t.el.style.transform = `translate3d(${t.x.toFixed(2)}px,0,0)`;
    }
  });

  // 쇼릴 화려한 효과(reelFx)
  if (p.reel && !fx) glitchBurst(p.reel, undo);

  p.links.forEach((a) => rollLink(a, undo));
};

export function VBulletproof() {
  return (
    <VariantShell id="3" setup={setup} lerp={0.09}>
      <HomeBody />
    </VariantShell>
  );
}
