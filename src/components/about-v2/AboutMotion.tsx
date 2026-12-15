"use client";

import type { ReactNode } from "react";
import { tilt, velocityBend } from "@/components/motion-v2/bend";
import type { V2Setup } from "@/components/motion-v2/engine";
import { Follow } from "@/components/motion-v2/follow";
import { MotionV2Root } from "@/components/motion-v2/MotionV2Root";

/**
 * /about-v2 — About(ALT Experience)과 같은 화면에 premotio.com 모션 느낌을 입힌 시안("/about"은 그대로).
 * 공통 틀은 components/motion-v2(GNB 첫 등장·글자 굴리기·스크롤 숨김, 큰 제목 글자 스프링, 휨), 여기서는 About에서 무엇을 움직일지만 정한다.
 * /home-v2에서 승인된 것만 가져오고 뺀 것(Lenis 덮어쓰기·본문 줄 마스크·본문 링크 굴리기)은 넣지 않는다 — 본문 글자는 기존 Reveal 그대로.
 * 사진은 모두 스크롤 위치가 정한 진행도를 스프링으로 따라간다(motion-v2/follow: 빠르게 지나가도 건너뛰지 않고 따라잡고, 살짝 넘쳤다 돌아옴).
 * 다 움직이고 나면(진행도 1, 휨 0) 변형이 모두 빠져 /about과 같은 자리·크기다.
 * - 큰 제목 4개([data-title]): 글자 스프링(engine)
 * - 히어로 사진 3장: 상자가 위에서부터 아래로 열리며(clip — 화면 아래에서 들어올 때 보이는 윗부분부터) 안쪽 사진이 1.2 → 1배,
 *   상자는 살짝 올라온다. 겹친 세 장은 스크롤 시차가 달라
 *   (뒤 사진은 느리게, 앞 사진은 빠르게) 내려가는 동안 층이 벌어진다 — 사진마다 화면에 다 들어온 스크롤 위치에서 시차 0이라
 *   그 순간은 피그마 배치 그대로(처음부터 보이는 사진은 맨 위에서).
 *   스크롤 빠르기에 따라 살짝 휜다(필름의 절반)
 * - 제작 필름: /home-v2 Showreel과 같음 — 크기·모서리 스크롤 연동(motion.css) + 휨
 * - 이미지 시퀀스(두 장·한 장): 상자가 살짝 올라오며 안쪽 사진이 1.15 → 1배, 두 장이면 왼쪽 → 오른쪽 차례. 휨
 * - 카드 스택: 스택이 들어오는 동안 카드가 한 장씩 띠 아래에서 올라와 제자리에 앉는다(스크롤 연동 + 스프링).
 *   호버·탭 동작과 자리는 그대로(AboutStack·globals.css), 움직임 곡선만 스프링(motion.css). 회색 → 검정 배경 전환도 그대로
 */

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** 문서 맨 위에서 요소 윗변까지 — 변형(움직이는 중의 이동)을 빼고 잰 레이아웃 자리 */
const docTop = (el: HTMLElement) => {
  let y = 0;
  for (let e: HTMLElement | null = el; e; e = e.offsetParent as HTMLElement | null) y += e.offsetTop;
  return y;
};

/** 세로 이동 + 휨(perspective rotateX)을 한 변형으로 — 둘 다 없으면 빈 값(원래 자리) */
const move = (y: number, tilted: string) => {
  const t = Math.abs(y) >= 0.01 ? `translate3d(0, ${y.toFixed(2)}px, 0)` : "";
  return t && tilted ? `${t} ${tilted}` : t || tilted;
};

/** 사진 한 장 — 진행도 0(들어오기 전) ~ 1(제자리) */
type Shot = {
  box: HTMLElement;
  img: HTMLElement | null;
  /** 진행도(스크롤 연동 + 스프링). 필름은 크기를 CSS가 움직여 없다 */
  f: Follow | null;
  /** 상자가 위에서부터 아래로 열린다(히어로) */
  open: boolean;
  /** 시차 — 스크롤 1px당 움직이는 px(+ 느리게 · - 빠르게, 히어로만). 사진이 화면에 다 들어온 스크롤 위치(driftAt)에서 0 */
  drift: number;
  driftAt: number;
  /** 올라오는 거리(화면 높이 비율) */
  lift: number;
  /** 안쪽 사진 시작 배율 - 1 */
  zoom: number;
  /** 휨 세기(최대 각도 ≈ 1.1 × deg) */
  deg: number;
  /** 진행 구간 — 상자 윗변이 화면 높이 from에서 시작해 화면 높이 span만큼 올라가면 1 */
  from: number;
  span: number;
  top: number;
  h: number;
  drawn: { tf: string; clip: string; scale: string };
};

const HERO = { lift: 0.04, zoom: 0.2, deg: 3, from: 0.98, span: 0.3, w: 7.5, zeta: 0.75, gap: 0.08 };
const HERO_DRIFT = [0.08, 0.03, -0.06]; // 위(맨 뒤) · 가운데 · 아래(맨 앞) 사진
const SEQ = { lift: 0.07, zoom: 0.15, deg: 6, from: 1, span: 0.45, w: 8, zeta: 0.7, gap: 0.06 };
// 카드: 스택 윗변이 화면 85%에 오면 시작, 카드마다 전체 진행의 44% 구간에서 띠 아래 → 제자리
const CARD = { from: 0.85, window: 0.44, w: 8.5, zeta: 0.65, gap: 0.035 };

type Card = { li: HTMLElement; f: Follow; d: number; drawn: string };

const aboutMotion: V2Setup = (kit) => {
  const { root, instant } = kit;

  // 1) 큰 제목 — 나눈 뒤에 제목을 보이게(motion.css, 그 전에는 Reveal 숨김 그대로)
  root.querySelectorAll<HTMLElement>("[data-title]").forEach((el) => {
    kit.rise(el, kit.split(el, "rise"));
    el.dataset.v2Split = "";
    kit.undo(() => delete el.dataset.v2Split);
  });

  // 2) 사진
  const shot = (box: HTMLElement, o: Partial<Shot> & { f: Follow | null }): Shot => ({
    box,
    img: box.querySelector("img"),
    open: false,
    drift: 0,
    driftAt: 0,
    lift: 0,
    zoom: 0,
    deg: 6,
    from: 1,
    span: 1,
    top: 0,
    h: 0,
    drawn: { tf: "", clip: "", scale: "" },
    ...o,
  });
  const heroBoxes = Array.from(root.querySelectorAll<HTMLElement>("h1[data-title] ~ [data-spread]"));
  const heroArea = heroBoxes[0]?.parentElement ?? null;
  const shots: Shot[] = heroBoxes.map((box, i) =>
    shot(box, { ...HERO, open: true, drift: HERO_DRIFT[i] ?? 0, f: new Follow(HERO.w, HERO.zeta, i * HERO.gap) }),
  );
  const film = root.querySelector<HTMLElement>("section > [data-spread]");
  if (film) shots.push(shot(film, { f: null, deg: 6 }));
  root.querySelectorAll<HTMLElement>("[data-alt-zone] [data-spread]").forEach((box) => {
    const parent = box.parentElement!;
    const col = parent.hasAttribute("data-alt-zone") ? 0 : Array.prototype.indexOf.call(parent.children, box) % 2; // 두 장이면 오른쪽이 늦게
    shots.push(shot(box, { ...SEQ, f: new Follow(SEQ.w, SEQ.zeta, col * SEQ.gap) }));
  });

  // 3) 카드 스택
  const stackEl = root.querySelector<HTMLElement>("[data-alt-stack]");
  const stage = stackEl?.querySelector<HTMLElement>("[data-alt-stack-stage]") ?? null;
  const cards: Card[] = stage
    ? Array.from(stage.children as HTMLCollectionOf<HTMLElement>).map((li, i) => ({
        li,
        f: new Follow(CARD.w, CARD.zeta, i * CARD.gap),
        d: 0,
        drawn: "",
      }))
    : [];
  const stack = { top: 0, h: 0, range: 1, gap: cards.length > 1 ? (1 - CARD.window) / (cards.length - 1) : 0 };

  let vh = window.innerHeight;
  let heroEnd = 0;
  let idle = false;
  kit.measure(() => {
    idle = false;
    vh = window.innerHeight;
    for (const s of shots) {
      s.top = docTop(s.box);
      s.h = s.box.offsetHeight;
      s.driftAt = Math.max(0, s.top + s.h - vh); // 처음부터 보이는 사진은 0(맨 위에서 피그마 배치 그대로)
    }
    heroEnd = heroArea ? docTop(heroArea) + heroArea.offsetHeight : 0;
    if (stackEl && stage && cards.length) {
      stack.top = docTop(stackEl);
      stack.h = stage.offsetHeight;
      stack.range = Math.max(stack.h * 0.8 + vh * 0.1, vh * 0.4);
      // 카드마다 띠 아래 끝 바로 밑에서 출발(쌓인 자리는 globals.css와 같은 비율: 위 여백 + 차례 × 간격, 카드 폭 기준)
      const cs = getComputedStyle(stage);
      const pad = parseFloat(cs.getPropertyValue("--pad")) || 0;
      const step = parseFloat(cs.getPropertyValue("--step")) || 0;
      const w = cards[0].li.offsetWidth;
      cards.forEach((c, i) => (c.d = stack.h - (pad + i * step) * w + 2));
    }
  });

  const shotGoal = (s: Shot, scroll: number) => clamp01((vh * s.from - (s.top - scroll)) / (vh * s.span));
  const stackGoal = (i: number, scroll: number) => {
    const p = clamp01((vh * CARD.from - (stack.top - scroll)) / stack.range);
    return clamp01((p - i * stack.gap) / CARD.window);
  };

  const bend = velocityBend();
  let fresh = true;
  let lastScroll = NaN;
  kit.frame((scroll, dt, time) => {
    // 처음: 창 폭이 바뀌어 다시 만들 때와 이미 지나간(화면 위로 올라간) 것은 바로 제자리, 나머지는 0에서 시작해 따라간다
    if (fresh) {
      fresh = false;
      for (const s of shots) s.f?.jump(instant || s.top + s.h - scroll < 0 ? shotGoal(s, scroll) : 0);
      cards.forEach((c, i) => c.f.jump(instant || stack.top + stack.h - scroll < 0 ? stackGoal(i, scroll) : 0));
    }
    const b = bend(scroll, dt);
    // 멈춰 있으면(스크롤·휨·스프링 모두 그대로) 아무것도 쓰지 않는다
    if (idle && scroll === lastScroll && b === 0 && dt > 0) return;
    lastScroll = scroll;
    let moving = b !== 0;

    for (const s of shots) {
      const y0 = s.top - scroll;
      if (s.f) {
        s.f.to(shotGoal(s, scroll), time);
        s.f.step(dt, time);
        moving ||= !s.f.settled;
      }
      const rest = s.f ? 1 - s.f.x : 0; // 넘치면 음수(살짝 더 올라갔다 돌아옴)
      const seen = y0 < vh + 100 && y0 + s.h > -100; // 화면 밖은 휘지 않는다(쓰기 줄이기)
      const y = rest * s.lift * vh + s.drift * (Math.min(Math.max(scroll, 0), heroEnd) - s.driftAt);
      const tf = move(y, seen ? tilt(b, s.deg) : "");
      if (tf !== s.drawn.tf) s.box.style.transform = s.drawn.tf = tf;
      if (s.open) {
        const clip = rest > 1e-4 ? `inset(0 0 ${(rest * 100).toFixed(2)}% 0)` : "none";
        if (clip !== s.drawn.clip) s.box.style.clipPath = s.drawn.clip = clip;
      }
      if (s.img && s.zoom) {
        const scale = rest > 1e-4 ? (1 + s.zoom * rest).toFixed(4) : ""; // 1배 아래로는 줄이지 않는다(가장자리가 비지 않게)
        if (scale !== s.drawn.scale) s.img.style.scale = s.drawn.scale = scale;
      }
    }

    cards.forEach((c, i) => {
      c.f.to(stackGoal(i, scroll), time);
      c.f.step(dt, time);
      moving ||= !c.f.settled;
      const tf = move((1 - c.f.x) * c.d, "");
      if (tf !== c.drawn) c.li.style.transform = c.drawn = tf;
    });
    idle = !moving;
  });

  kit.undo(() => {
    for (const s of shots) {
      s.box.style.transform = "";
      s.box.style.clipPath = "";
      if (s.img) s.img.style.scale = "";
    }
    cards.forEach((c) => (c.li.style.transform = ""));
  });
};

export function AboutMotion({ children }: { children: ReactNode }) {
  return (
    <MotionV2Root name="about" setup={aboutMotion}>
      {children}
    </MotionV2Root>
  );
}
