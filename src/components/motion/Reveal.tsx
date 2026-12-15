"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * 화면 진입 등장 모션
 * - [data-reveal] 글자 덩어리(문장·제목·라벨·목록·푸터): 글자마다 올라온다 — 3point14.ca 숫자 모션 코드와 같은 움직임.
 *   글자마다 자기 줄 칸 아래(가려진 곳)에서 2초 동안 cubic-bezier(0.13, 0.37, 0.06, 0.99)로 미끄러져 올라온다(투명도 변화 없음).
 *   원본은 글자마다 0.15초 간격인데, 긴 문장은 그대로면 수십 초가 걸려 줄마다 0.15초 간격·한 줄 안 글자는 8ms 간격으로 시작한다
 *   (짧은 목록과 긴 문단이 같은 빠르기로 보이게 — 고객 피드백 11/18). 덩어리 윗변이 화면 높이 90%에 닿으면 시작한다
 *   (고객 피드백 12/9: 70%에서 시작하니 화면에 들어온 뒤 시간 텀을 두고 올라와 늦음).
 *   다 올라오면 나눔을 풀어 원래 글자 그대로 되돌린다(React가 가진 글자 노드를 그대로 다시 넣음).
 * - [data-reveal-sweep](흐르는 파트너 줄): 늘 옆으로 흐르고 있어 읽는 순서가 화면 순서와 달라,
 *   글자 시작 시각을 화면 위치(덩어리 왼쪽부터의 거리)로 정한다. 푸터가 드러나기 전에 다 올라오도록
 *   화면에 들어오기 직전(화면 아래 끝 + 10%)에 시작한다(고객 피드백 12/9).
 * - [data-spread] 이미지·영상 상자: 가운데의 좁은 평행사변형에서 좌우로 퍼지며 반듯한 사각형이 된다.
 *   상자가 거의 다(85%) 화면에 올라오면 틈 없이 바로 1초 동안 펼친다
 *   (고객 피드백 12/2: 11/20에 늦춘 0.25초 틈·1.4초가 "올라온 뒤 텀이 있고 극단적으로 느림").
 * 다시 보기: 요소가 화면 아래로 완전히 내려가면(위로 스크롤해 되돌아가면) 처음 숨김 상태로 되돌려,
 * 다시 스크롤해 내려오면 또 재생된다(resetReveal). 화면 위로 지나간 요소는 그대로 둔다.
 * 숨김 모양은 globals.css(html.reveal-on일 때만 — 첫 그림 전 layout의 스크립트가 붙이고, 동작 줄이기면 안 붙음).
 * 푸터 안([data-footer])은 화면 진입이 아니라 푸터가 드러날 때 Footer가 playReveal로 직접 재생한다.
 */
const EASE = "cubic-bezier(0.4, 0, 0.1, 1)"; // 상자 퍼짐(푸터 로고와 같은 곡선)
// 글자(3point14.ca 숫자 모션과 같은 값: 2초, cubic-bezier(0.13, 0.37, 0.06, 0.99))
const CHAR_MS = 2000; // 글자 한 개가 올라오는 시간
const CHAR_EASE = "cubic-bezier(0.13, 0.37, 0.06, 0.99)";
const CHAR_STEP_MS = 8; // 한 줄 안 다음 글자까지(짧은 줄·긴 줄 모두 같은 빠르기로 보이게 글자 간격을 같게)
const CHAR_SPREAD_MS = 400; // 한 줄 안 글자 시작을 나눠 갖는 최대 시간(아주 긴 줄)
const CHAR_LINE_MS = 150; // 줄 한 칸
// 흐르는 줄: 화면 위치로 왼쪽부터 쓸고 지나간다 — 2.8px/ms(긴 문장 한 줄과 같은 빠르기)가 "너무 느림"(고객 피드백 12/9)이라
// 살짝 빠르게 3.8px/ms(1560 화면 폭을 약 0.4초)
const SWEEP_PX_PER_MS = 3.8;
const CHAR_FROM = { transform: "translateY(100%)" };
const CHAR_TO = { transform: "translateY(0)" };

/** 움직이는 한 단위 — box: 줄을 찾을 때 재는 자리, move: 움직이는 요소, pos: 읽는 순서(공백도 한 칸) */
type Unit = { box: Element; move: Element; pos: number };

/**
 * 덩어리 안 글자를 한 글자씩 나눈다. 레이아웃이 원래와 같도록
 * - 글자 노드 하나는 감싸개 span 하나로 바꾼다(플렉스 안이어도 항목 수가 그대로)
 * - 단어는 그대로 묶는다(영문 단어·keep-all 구간은 단어 안에서 줄이 안 바뀌게 nowrap,
 *   그 외 한글은 원래처럼 글자 사이에서 바뀔 수 있음). 글자는 인라인 블록 + 안쪽 블록(안쪽이 자기 높이만큼 움직임).
 *   인라인 블록의 아래 변에서 잘라(clip-path — 레이아웃·기준선은 그대로) 칸 아래로 내려간 글자는 보이지 않는다
 * - 공백은 움직이지 않는 글자 노드로 두고 순서만 한 칸 센다
 * 글자 없는 요소(아이콘)는 통째로 한 단위. 되돌리기 함수를 함께 준다.
 * 속도: 글자 노드를 바꿔 끼우는 건 다 읽은 뒤 한꺼번에 한다 — 읽고 바꾸기를 번갈아 하면 글자 노드마다
 * 페이지 전체 스타일을 다시 계산해(파트너 줄처럼 노드가 많으면 수십 번) 스크롤이 순간 멈췄다.
 * 글자 간격: 한 글자씩 떼면 폰트의 글자 사이 간격 보정(커닝)이 빠져, 다 올라온 뒤 원래 글자로 되돌리는 순간
 * 글자가 옆으로 1~5px "탁" 움직였다(12/13). 떼기 전 원래 글자 위치를 재 두고, 뗀 뒤 같은 단어 안 앞 글자와의 간격이
 * 원래와 같도록 글자 칸 왼쪽 여백을 맞춘다(읽기 → 바꾸기 → 읽기 → 여백 쓰기, 번갈아 하지 않음).
 * 단어 사이(공백)는 맞추지 않는다 — 양쪽 맞춤 문단은 줄마다 공백 폭이 달라, 공백까지 맞추면 줄바꿈이 바뀌고
 * 단어가 겹쳤다(모바일 390). 단어 폭만 원래와 같으면 줄바꿈·공백은 브라우저가 원래대로 다시 잡는다.
 */
function splitChars(root: HTMLElement) {
  const units: Unit[] = [];
  const undo: (() => void)[] = [];
  const swaps: [ChildNode, HTMLElement][] = [];
  const kern: { box: HTMLElement; node: Text; at: number; len: number; word: number }[] = [];
  let pos = 0;
  let words = 0;
  const walk = (node: Node) => {
    for (const child of Array.from(node.childNodes)) {
      if (child.nodeType === Node.TEXT_NODE) {
        const text = child.textContent ?? "";
        if (!/\S/.test(text)) continue;
        const keepAll = getComputedStyle(child.parentElement ?? root).wordBreak === "keep-all";
        const wrap = document.createElement("span");
        let at = 0; // 원래 글자 노드 안의 위치(커닝 재기용)
        for (const t of text.split(/(\s+)/).filter(Boolean)) {
          if (/^\s+$/.test(t)) {
            pos += 1;
            at += t.length;
            wrap.append(t);
            continue;
          }
          const word = document.createElement("span");
          words += 1;
          if (keepAll || !/[ㄱ-힝]/.test(t)) word.style.whiteSpace = "nowrap";
          for (const c of Array.from(t)) {
            const box = document.createElement("span");
            box.style.display = "inline-block";
            box.style.clipPath = "inset(-0.5em -0.2em 0 -0.2em)"; // 아래 변만 칸에 맞춰 자르고 위·옆 글자 삐침은 살린다
            const move = document.createElement("span");
            move.style.display = "block";
            move.textContent = c;
            box.append(move);
            word.append(box);
            units.push({ box, move, pos: pos++ });
            kern.push({ box, node: child as Text, at, len: c.length, word: words });
            at += c.length;
          }
          wrap.append(word);
        }
        swaps.push([child as ChildNode, wrap]);
        undo.push(() => wrap.replaceWith(child));
      } else if (child instanceof Element && !(child instanceof HTMLBRElement)) {
        if (child.textContent?.trim()) walk(child);
        else units.push({ box: child, move: child, pos: pos++ });
      }
    }
  };
  walk(root);
  const range = document.createRange();
  const want = kern.map(({ node, at, len }) => {
    range.setStart(node, at);
    range.setEnd(node, at + len);
    return range.getBoundingClientRect();
  });
  for (const [child, wrap] of swaps) child.replaceWith(wrap);
  const got = kern.map(({ box }) => box.getBoundingClientRect());
  const fixes: [HTMLElement, number][] = [];
  for (let i = 1; i < kern.length; i++) {
    // 같은 단어 안에서, 원래도 뗀 뒤에도 앞 글자와 같은 줄일 때만 맞춘다
    if (kern[i].word !== kern[i - 1].word) continue;
    if (Math.abs(want[i].top - want[i - 1].top) > 1 || Math.abs(got[i].top - got[i - 1].top) > 1) continue;
    const d = want[i].left - want[i - 1].left - (got[i].left - got[i - 1].left);
    if (Math.abs(d) > 0.05) fixes.push([kern[i].box, d]);
  }
  for (const [box, d] of fixes) box.style.marginLeft = `${d}px`;
  return { units, restore: () => undo.reverse().forEach((f) => f()) };
}

/**
 * 단위들을 화면에 놓인 줄 번호로 나눈다(읽는 순서대로, 지금 줄의 아래 변 아래에서 시작하면 다음 줄).
 * 줄 가운데에 놓인 작은 아이콘(다이아몬드)은 같은 줄로 센다.
 */
function lineIndexes(units: Element[]) {
  let line = -1;
  let bottom = -Infinity;
  return units.map((u) => {
    const r = u.getBoundingClientRect();
    if (r.top >= bottom - 1) {
      line += 1;
      bottom = r.bottom;
    } else bottom = Math.max(bottom, r.bottom);
    return line;
  });
}

/**
 * 아이콘(다이아몬드)도 글자처럼 줄 아래 변 밑에서 가려진 채 올라오게 하는 키프레임 — 자기 칸이 없어서,
 * 글자와 똑같이 한 줄 높이(부모 요소 높이)만큼 아래에서 시작해 글자와 같은 간격을 유지하며 함께 올라오고,
 * 같은 곡선으로 함께 움직이는 clip-path가 화면 기준으로 줄 아래 변(부모의 아래 변)에 고정된 가림막 역할을 한다.
 */
function iconFrames(el: Element) {
  const r = el.getBoundingClientRect();
  const p = (el.parentElement ?? el).getBoundingClientRect();
  const lift = p.height; // 글자가 움직이는 거리(한 줄 높이)와 같게
  const below = r.bottom - p.bottom; // 아래 가림 위치(아이콘 아래 변 기준, 음수 = 더 아래)
  const room = 20; // 위·옆은 넉넉히 보이게
  return [
    { transform: `translateY(${lift}px)`, clipPath: `inset(${-(room + lift)}px -${room}px ${below + lift}px -${room}px)` },
    { transform: "translateY(0)", clipPath: `inset(${-room}px -${room}px ${below}px -${room}px)` },
  ];
}

/** 재생 중·재생한 덩어리의 애니메이션과 글자 나눔 되돌리기(다시 숨길 때 쓴다) */
const played = new WeakMap<HTMLElement, { anims: Animation[]; restore: () => void }>();

/** 재생한 덩어리를 처음 숨김 상태로 되돌린다(다음에 화면에 들어오면 다시 재생) */
export function resetReveal(el: HTMLElement) {
  const p = played.get(el);
  if (!p) return;
  played.delete(el);
  p.anims.forEach((a) => a.cancel());
  p.restore();
  delete el.dataset.revealed;
}

/** 한 덩어리를 재생한다(화면 진입 또는 푸터가 드러날 때) */
export function playReveal(el: HTMLElement) {
  if (!document.documentElement.classList.contains("reveal-on") || "revealed" in el.dataset) return;
  el.dataset.revealed = "";
  if (el.hasAttribute("data-spread")) {
    const a = el.animate(
      [
        { clipPath: "polygon(31.9% 0%, 41.9% 0%, 68.1% 100%, 58.1% 100%)" },
        { clipPath: "polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)" },
      ],
      { duration: 1000, easing: EASE, fill: "forwards" },
    );
    played.set(el, { anims: [a], restore: () => {} });
    return;
  }
  // 덩어리 자체는 바로 보이게 두고(숨김 CSS를 덮음), 줄 a의 글자 k를
  // a×0.15초 + k×8ms(긴 줄은 줄 전체 0.4초 안, 흐르는 줄은 화면 위치로) 뒤 2초 동안 올린다
  const show = el.animate([{ opacity: 1 }, { opacity: 1 }], { duration: 1, fill: "forwards" });
  const parts = splitChars(el);
  let split = true;
  const restore = () => {
    if (split) parts.restore();
    split = false;
  };
  const { units } = parts;
  const lines = lineIndexes(units.map((u) => u.box));
  const first = new Map<number, number>();
  const last = new Map<number, number>();
  units.forEach((u, k) => {
    if (!first.has(lines[k])) first.set(lines[k], u.pos);
    last.set(lines[k], u.pos);
  });
  const sweep = el.hasAttribute("data-reveal-sweep");
  const left = el.getBoundingClientRect().left;
  // 위치는 전부 먼저 재고 애니메이션은 그 뒤에 한꺼번에 건다 — 걸 때마다 다음 글자 위치를 재면
  // 글자마다 레이아웃을 다시 계산해(파트너 줄 수백 번) 스크롤이 0.1초 넘게 멈췄다
  const plan = units.map((u, k) => {
    const a = lines[k];
    const n = last.get(a)! - first.get(a)! + 1;
    const step = n > 1 ? Math.min(CHAR_STEP_MS, CHAR_SPREAD_MS / (n - 1)) : 0;
    const along = sweep ? Math.max(0, u.box.getBoundingClientRect().left - left) / SWEEP_PX_PER_MS : step * (u.pos - first.get(a)!);
    const frames = u.box === u.move ? iconFrames(u.move) : [CHAR_FROM, CHAR_TO];
    return { move: u.move, frames, delay: a * CHAR_LINE_MS + along };
  });
  const anims = plan.map(({ move, frames, delay }) =>
    move.animate(frames, { duration: CHAR_MS, easing: CHAR_EASE, delay, fill: "both" }),
  );
  played.set(el, { anims: [show, ...anims], restore });
  // 다 올라오면 글자 나눔을 풀어 원래 글자로 되돌린다(중간에 다시 숨기면 취소돼 여기로 오지 않는다)
  Promise.all(anims.map((a) => a.finished))
    .then(() => {
      anims.forEach((a) => a.cancel());
      restore();
    })
    .catch(() => undefined);
}

export function Reveal() {
  const pathname = usePathname();

  useEffect(() => {
    if (!document.documentElement.classList.contains("reveal-on")) return;
    const watch = (margin: string) => {
      const io = new IntersectionObserver(
        (entries) =>
          entries.forEach(({ target, isIntersecting }) => {
            if (isIntersecting) playReveal(target as HTMLElement);
          }),
        { rootMargin: margin },
      );
      return io;
    };
    const text = watch("0px 0px -10% 0px"); // 글자: 윗변이 화면 높이 90%에 닿을 때
    // 흐르는 파트너 줄: 페이지 맨 아래(푸터 바로 위)라 화면에 들어오자마자 푸터가 드러나기 시작한다 —
    // 푸터가 보이기 전에 다 올라오도록 화면 아래 끝보다 화면 높이 10% 앞(아직 안 보일 때)에서 시작한다(고객 피드백 12/9)
    const ahead = watch("0px 0px 10% 0px");
    // 이미지·영상 상자: 상자가 85% 넘게(화면보다 크면 화면 높이의 85%) 세로로 보일 때.
    // 크롬은 상자 자신의 clip-path(접힌 평행사변형, 폭 36%)로 보이는 비율을 잘라 최대 0.36까지만 올라가므로,
    // 1%마다 알림을 받아 높이로 판단한다(평행사변형도 위아래 끝까지 닿아 높이는 그대로다)
    const box = new IntersectionObserver(
      (entries) =>
        entries.forEach(({ target, intersectionRect, boundingClientRect, rootBounds }) => {
          const need = Math.min(boundingClientRect.height, rootBounds?.height ?? window.innerHeight) * 0.85;
          if (intersectionRect.height >= need) playReveal(target as HTMLElement);
        }),
      { threshold: Array.from({ length: 101 }, (_, i) => i / 100) },
    );
    // 화면 아래로 완전히 내려가면(위로 스크롤해 되돌아가면) 다시 숨긴다 → 다시 내려오면 또 재생.
    // 미리 시작하는 파트너 줄과 맞추려고 화면 아래 끝보다 10% 더 내려가야 숨긴다(화면 밖이라 보이지 않는다)
    const out = new IntersectionObserver(
      (entries) =>
        entries.forEach(({ target, isIntersecting, boundingClientRect, rootBounds }) => {
          if (!isIntersecting && boundingClientRect.top >= (rootBounds?.bottom ?? window.innerHeight)) resetReveal(target as HTMLElement);
        }),
      { rootMargin: "0px 0px 10% 0px" },
    );
    // v2 모션 시안(/home-v2·/about-v2, [data-motion-v2])의 큰 제목(h2·[data-title])·사진 상자는 그 페이지의 모션
    // (components/motion-v2)이 따로 움직인다
    document.querySelectorAll<HTMLElement>("[data-reveal], [data-spread]").forEach((el) => {
      // 모션 시안 /1·/2·/4([data-own-motion])는 화면 진입 모션 전부를 그 시안이 직접 건다(components/variants)
      if (el.closest("[data-footer], [data-own-motion]") || el.matches("[data-motion-v2] :is(h2, [data-title], [data-spread])")) return;
      (el.hasAttribute("data-spread") ? box : el.hasAttribute("data-reveal-sweep") ? ahead : text).observe(el);
      out.observe(el);
    });
    return () => {
      text.disconnect();
      ahead.disconnect();
      box.disconnect();
      out.disconnect();
    };
  }, [pathname]);

  return null;
}
