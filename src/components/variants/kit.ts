import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { splitChars, type Char } from "@/components/motion-v2/split";

/**
 * 모션 시안(/1 ~ /4) 공통 도구 — GSAP + ScrollTrigger(Lenis가 창 스크롤을 움직이므로 창 스크롤 기준 그대로 쓴다).
 * 시안 페이지를 떠나면 gsap.context().revert()로 나눈 글자·걸어 둔 모양을 모두 되돌린다.
 */
gsap.registerPlugin(ScrollTrigger);

export { gsap, ScrollTrigger };

/** 글자 나누기(커닝 유지, motion-v2/split) — clip: 글자 칸 아래 변을 잘라 칸 아래에서 올라오는 글자가 보이지 않게(마스크) */
export function chars(el: HTMLElement, undo: (fn: () => void) => void, clip = false): Char[] {
  const s = splitChars(el, "rise");
  undo(s.restore);
  if (clip) s.chars.forEach((c) => (c.box.style.clipPath = "inset(-0.35em -0.2em 0 -0.2em)"));
  return s.chars;
}

/** 단어 나누기 — 글자 채우기(스크롤에 맞춰 흐린 글자가 진해짐)용. 줄바꿈은 원래와 같다 */
export function words(el: HTMLElement, undo: (fn: () => void) => void): HTMLElement[] {
  const out: HTMLElement[] = [];
  const swaps: [Text, HTMLElement][] = [];
  const walk = (node: Node) => {
    for (const child of Array.from(node.childNodes)) {
      if (child.nodeType === Node.TEXT_NODE) {
        const text = child.textContent ?? "";
        if (!/\S/.test(text)) continue;
        const wrap = document.createElement("span");
        for (const t of text.split(/(\s+)/).filter(Boolean)) {
          if (/^\s+$/.test(t)) {
            wrap.append(t);
            continue;
          }
          const w = document.createElement("span");
          w.textContent = t;
          wrap.append(w);
          out.push(w);
        }
        swaps.push([child as Text, wrap]);
      } else if (child instanceof HTMLElement && !(child instanceof HTMLBRElement)) {
        walk(child);
      }
    }
  };
  walk(el);
  for (const [node, wrap] of swaps) node.replaceWith(wrap);
  undo(() => swaps.forEach(([node, wrap]) => wrap.replaceWith(node)));
  return out;
}

/**
 * 링크 글자 굴리기(Spyker 버튼·premotio 메뉴) — 마우스를 올리면 글자가 위로 빠지고 같은 글자가 아래에서 올라온다.
 * 링크 안 글자를 칸(잘라냄) + 원래 글자 + 아래 복제로 바꾼다
 */
export function rollLink(link: HTMLElement, undo: (fn: () => void) => void) {
  const s = splitChars(link, "roll");
  undo(s.restore);
  const a = s.chars.map((c) => c.a!);
  const b = s.chars.map((c) => c.b!);
  gsap.set(b, { yPercent: 110 });
  let tl: gsap.core.Timeline | undefined;
  const play = (e: PointerEvent) => {
    if (e.pointerType !== "mouse" || tl?.isActive()) return;
    tl = gsap
      .timeline({ onComplete: () => void (gsap.set(a, { yPercent: 0 }), gsap.set(b, { yPercent: 110 })) })
      .to(a, { yPercent: -110, duration: 0.5, ease: "expo.out", stagger: 0.018 }, 0)
      .to(b, { yPercent: 0, duration: 0.5, ease: "expo.out", stagger: 0.018 }, 0);
  };
  link.addEventListener("pointerenter", play);
  undo(() => link.removeEventListener("pointerenter", play));
}

/**
 * 스크롤 빠르기(px/초)를 부드럽게 따라가는 값 — 마키 가속·이미지 휨·기울임에 쓴다. 매 프레임 scroll(Lenis 위치)을 넣는다
 */
export function velocity() {
  let prev = NaN;
  let v = 0;
  return (scroll: number, dt: number) => {
    if (!(dt > 0)) return v;
    const raw = Number.isNaN(prev) ? 0 : (scroll - prev) / dt;
    prev = scroll;
    v += (raw - v) * (1 - Math.exp(-dt / 0.12));
    if (Math.abs(v) < 0.5) v = 0;
    return v;
  };
}

/** 처음 로딩(히어로 인트로)이 끝나 스크롤이 풀리고 레이아웃이 정해지면 위치를 다시 잰다 */
export function refreshWhenSettled(root: HTMLElement, undo: (fn: () => void) => void) {
  let t = 0;
  const refresh = () => {
    window.clearTimeout(t);
    t = window.setTimeout(() => ScrollTrigger.refresh(), 150);
  };
  const intro = root.querySelector("[data-hero-intro]");
  const mo = new MutationObserver(refresh);
  if (intro) mo.observe(intro, { attributes: true, attributeFilter: ["data-hero-intro"] });
  const ro = new ResizeObserver(refresh);
  const main = document.querySelector("main");
  if (main) ro.observe(main);
  document.fonts.ready.then(refresh);
  undo(() => {
    mo.disconnect();
    ro.disconnect();
    window.clearTimeout(t);
  });
}

/** Lenis 부드러움(lerp)을 바꾸고 이전 값을 돌려준다 */
export function setLerp(lenis: { options: { lerp?: number } }, lerp: number | undefined) {
  const before = lenis.options.lerp;
  lenis.options.lerp = lerp;
  return before;
}

/** Home 화면(HomeSections) 안의 요소 — 배치는 그대로 두고 모션만 걸기 위해 찾는다 */
export function homeParts(root: HTMLElement) {
  const q = <T extends Element = HTMLElement>(sel: string, from: ParentNode = root) => from.querySelector<T & HTMLElement>(sel);
  const hero = q("[data-hero]");
  const about = q("section[data-ink-scope]");
  const sections = Array.from(root.querySelectorAll<HTMLElement>("section")).filter((s) => !s.hasAttribute("data-hero"));
  const reel = q("[data-spread]");
  const reelSection = reel?.closest("section") ?? null;
  const services = sections[2] ?? null;
  const partners = sections[3] ?? null;
  return {
    hero,
    sections,
    about,
    aboutLabel: about ? q("p", about) : null,
    aboutLines: about ? Array.from(about.querySelectorAll<HTMLElement>("[data-ink-paint]")) : [],
    aboutBody: about ? q("[data-reveal]", about) : null,
    reelSection,
    reelLabel: reelSection ? q("p", reelSection) : null,
    reel,
    reelVideo: reel ? q("video, img", reel) : null,
    services,
    servicesLabel: services ? q("p", services) : null,
    servicesTitle: services ? q("h2", services) : null,
    servicesLists: services ? Array.from(services.querySelectorAll<HTMLElement>("ul")) : [],
    partners,
    partnersLabel: partners ? q("p", partners) : null,
    partnersBox: partners ? q("[data-reveal-sweep]", partners) : null,
    marquees: partners ? Array.from(partners.querySelectorAll<HTMLElement>(".animate-marquee")) : [],
    links: Array.from(root.querySelectorAll<HTMLElement>("section a[href]")),
  };
}

/**
 * 줄 덩어리(About 헤드라인 줄처럼 글자를 나누면 그라데이션이 깨지는 것) 마스크 등장 — 아래 변에서부터 열리며 올라온다.
 * 돌려주는 값: 처음 숨김 상태를 거는 함수와 재생 tween 만들기
 */
export const lineHidden = { yPercent: 100, skewY: 7, transformOrigin: "0% 100%", clipPath: "inset(0% 0% 100% 0%)" };
export const lineShown = { yPercent: 0, skewY: 0, clipPath: "inset(-20% -5% -20% -5%)" };

/**
 * 단어 마스크 나누기 — 단어마다 잘라내는 칸(overflow clip) + 안쪽 움직이는 층. 줄 번호(line)도 함께 준다.
 * 줄을 통째로 다시 만들지 않으므로 줄바꿈·배치는 원래와 같고, 같은 줄 단어를 함께 움직이면 "줄 마스크"처럼 보인다
 */
export function maskWords(el: HTMLElement, undo: (fn: () => void) => void) {
  const items: { box: HTMLElement; move: HTMLElement }[] = [];
  const swaps: [Text, HTMLElement][] = [];
  const walk = (node: Node) => {
    for (const child of Array.from(node.childNodes)) {
      if (child.nodeType === Node.TEXT_NODE) {
        const text = child.textContent ?? "";
        if (!/\S/.test(text)) continue;
        const wrap = document.createElement("span");
        for (const t of text.split(/(\s+)/).filter(Boolean)) {
          if (/^\s+$/.test(t)) {
            wrap.append(t);
            continue;
          }
          const box = document.createElement("span");
          // 아래 변만 자른다(위·옆은 넉넉히 — 악센트·기울임이 잘리지 않게)
          box.style.cssText = "display:inline-block;vertical-align:top;clip-path:inset(-0.5em -0.3em -0.08em -0.3em)";
          const move = document.createElement("span");
          move.style.display = "inline-block";
          move.textContent = t;
          box.append(move);
          wrap.append(box);
          items.push({ box, move });
        }
        swaps.push([child as Text, wrap]);
      } else if (child instanceof HTMLElement && !(child instanceof HTMLBRElement)) {
        walk(child);
      }
    }
  };
  walk(el);
  for (const [node, wrap] of swaps) node.replaceWith(wrap);
  undo(() => swaps.forEach(([node, wrap]) => wrap.replaceWith(node)));
  // 줄 번호: 칸 윗변이 같은 단어끼리 한 줄
  const tops: number[] = [];
  const lines = items.map(({ box }) => {
    const top = Math.round(box.getBoundingClientRect().top);
    let i = tops.findIndex((t) => Math.abs(t - top) < 4);
    if (i < 0) i = tops.push(top) - 1;
    return i;
  });
  return items.map((it, k) => ({ ...it, line: lines[k] }));
}

/** 같은 줄끼리 묶은 움직이는 층 목록(줄 순서) */
export function byLine(words: { move: HTMLElement; line: number }[]) {
  const out: HTMLElement[][] = [];
  words.forEach(({ move, line }) => (out[line] ??= []).push(move));
  return out.filter(Boolean);
}
