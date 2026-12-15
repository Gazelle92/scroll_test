"use client";

import type { ReactNode } from "react";
import { tilt, velocityBend } from "@/components/motion-v2/bend";
import type { V2Setup } from "@/components/motion-v2/engine";
import { MotionV2Root } from "@/components/motion-v2/MotionV2Root";

/**
 * /home-v2 — Home과 같은 화면에 premotio.com의 모션 느낌을 입힌 시안. 공통 틀은 components/motion-v2(GNB 첫 등장·글자 굴리기·
 * 스크롤 숨김, 큰 제목 글자 스프링), 여기서는 Home에서 무엇을 움직일지만 정한다("/" Home은 그대로).
 * 사용자 결정 12/14: 메뉴·큰 타이틀·쇼릴만 v2, 나머지는 기존 Home과 같음(스크롤은 사이트 기본 Lenis, 글자 등장은 Reveal).
 * - 큰 제목(About 헤드라인·Specialize in): 글자 스프링(engine). About 헤드라인의 오렌지 → 검정 스크롤 색 변화
 *   (globals.css [data-ink])는 그대로 — 글자마다 같은 그라데이션을 칠한다(motion.css). Specialize in은 기존 글자 등장(Reveal)이 건너뛴다
 * - Showreel: 스크롤 빠르기에 따라 살짝 휜다(motion-v2/bend). 크기·모서리 스크롤 연동은 CSS(motion.css).
 *   기존 상자 퍼짐(Reveal)은 건너뛴다
 */
const homeMotion: V2Setup = (kit) => {
  const { root } = kit;

  const ink = root.querySelector<HTMLElement>("[data-ink]");
  if (ink) {
    const paints = Array.from(ink.querySelectorAll<HTMLElement>("[data-ink-paint]"));
    const parts = paints.map((p) => {
      p.dataset.v2Split = "";
      kit.undo(() => delete p.dataset.v2Split);
      return kit.split(p, "rise");
    });
    // 글자마다 칠하는 그라데이션 자리 = 줄 왼쪽에서 떨어진 거리(읽기를 먼저 다 하고 쓴다)
    const dx = paints.flatMap((p, i) => {
      const left = p.getBoundingClientRect().left;
      return parts[i].map((c) => c.box.getBoundingClientRect().left - left);
    });
    const chars = parts.flat();
    chars.forEach((c, i) => c.move.style.setProperty("--v2-dx", `${dx[i].toFixed(2)}px`));
    kit.rise(ink, chars);
  }
  const title = root.querySelector<HTMLElement>("section:not([data-ink-scope]) h2");
  if (title) kit.rise(title, kit.split(title, "rise"));

  // Showreel 휨
  const reel = root.querySelector<HTMLElement>("[data-spread]");
  if (!reel) return;
  const bend = velocityBend();
  let drawn = 0;
  kit.frame((scroll, dt) => {
    const b = bend(scroll, dt);
    if (b === drawn || (b && Math.abs(b - drawn) < 2e-3)) return;
    drawn = b;
    reel.style.transform = tilt(b);
  });
  kit.undo(() => (reel.style.transform = ""));
};

export function MotionV2({ children }: { children: ReactNode }) {
  return (
    <MotionV2Root name="home" setup={homeMotion}>
      {children}
    </MotionV2Root>
  );
}
