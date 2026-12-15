import { gsap } from "gsap";
import { splitChars, type Char, type SplitMode } from "./split";

/**
 * v2 모션 시안(/home-v2, /about-v2)이 함께 쓰는 틀 — premotio.com 모션 느낌. 페이지 감싸개([data-motion-v2], MotionV2Root) 안에서만 동작하고,
 * 페이지를 떠나면 나눈 글자·걸어 둔 모양을 모두 원래대로 되돌린다.
 * 사용자 결정 12/14(/home-v2에서 승인): 스크롤은 사이트 기본 Lenis, 본문 글자 등장은 기존 Reveal 그대로.
 * - GNB 메뉴 첫 등장: GNB가 나타날 때 글자가 아래에서 올라온다(0.7초 back.out(1.7), 0.015초 간격).
 *   Home은 로딩 화면이 끝나 GNB가 나타날 때, 다른 페이지는 바로
 * - GNB 메뉴 글자 굴리기: 마우스를 올리면 글자가 위로 빠지고(0.45초 power3.out)
 *   복제가 아래에서 늘어난 채 들어온다(0.7초 back.out(1.7)), 글자 간격 0.025초
 * - GNB 숨김·나타남(아래로 스크롤하면 숨고 위로 스크롤하면 나타남, Gnb)은 0.45초로(motion-v2.css)
 * - 큰 제목(rise): 글자마다 아래에서 늘어난 채(yPercent 50, scaleY 1.4, 투명) 스프링으로 올라온다
 *   (감쇠비 0.5 — 약 16% 넘쳤다 돌아옴, 1.4초, 글자 간격 0.025초). 스크롤 위치에 묶여, 제목 윗변이 화면 90% → 70%를
 *   지나는 동안 앞 글자부터 차례로 나오고, 위로 되돌리면 quad-out으로 다시 내려간다. 빠르게 지나가도 건너뛰지 않는다.
 * 페이지마다 다른 부분(어느 제목·사진을 어떻게 움직일지)은 setup(V2Kit)으로 받는다.
 */

const IN = 0.7; // 들어오는 글자(GNB 첫 등장·굴리기)
const OUT = 0.45; // 빠지는 글자·되돌아가는 모션
const STAGGER = 0.025;
const RISE = { dur: 1.4, y: 50, sy: 1.4 }; // 제목 글자
const ROLL = 135; // 굴리기·GNB 등장 거리(%)
const START = 0.9; // 윗변이 화면 높이 90%를 지나면 시작
const RISE_SPAN = 0.25; // 제목 글자가 다 나오는 스크롤 거리(화면 높이 비율)

/** 감쇠비 0.5 스프링(약 16% 넘쳤다 돌아옴) — 1.4초 동안 자리 잡는다. 끝값은 정확히 1 */
const spring = (() => {
  const zeta = 0.5;
  const w = 6.5;
  const wd = w * Math.sqrt(1 - zeta * zeta);
  const x = (t: number) => {
    const s = t * RISE.dur;
    return 1 - Math.exp(-zeta * w * s) * (Math.cos(wd * s) + ((zeta * w) / wd) * Math.sin(wd * s));
  };
  const end = x(1);
  return (t: number) => x(t) + (1 - end) * t;
})();

/** 동시에 시작하는 것들 사이 최소 간격 — 다음 시작까지 기다릴 시간(초)을 준다 */
type Queue = { next: number };
const wait = (q: Queue, gap: number) => {
  const now = gsap.ticker.time;
  const at = Math.max(now, q.next);
  q.next = at + gap;
  return at - now;
};

type Rise = { anchor: HTMLElement; moves: HTMLElement[]; shown: boolean[]; top: number; inQ: Queue; outQ: Queue };

/** 링크 글자 굴리기 — 마우스를 올리거나 키보드로 초점이 오면 한 번 굴린다. 떼는 함수를 준다 */
function roll(link: HTMLElement, chars: Char[]) {
  const a = chars.map((c) => c.a!);
  const b = chars.map((c) => c.b!);
  gsap.set(b, { yPercent: ROLL, transformOrigin: "50% 100%" });
  let tl: gsap.core.Timeline | undefined;
  const play = (e: Event) => {
    if (e instanceof PointerEvent ? e.pointerType !== "mouse" : !link.matches(":focus-visible")) return;
    if (tl?.isActive()) return;
    tl = gsap
      .timeline({
        // 다 굴러가면 원래 글자를 제자리로, 복제를 아래로 — 같은 모양이라 바뀌는 순간이 보이지 않는다
        onComplete: () => {
          gsap.set(a, { yPercent: 0 });
          gsap.set(b, { yPercent: ROLL, scaleY: 1 });
        },
      })
      .to(a, { yPercent: -ROLL, duration: OUT, ease: "power3.out", stagger: STAGGER }, 0)
      .fromTo(b, { yPercent: ROLL, scaleY: 1.3 }, { yPercent: 0, scaleY: 1, duration: IN, ease: "back.out(1.7)", stagger: STAGGER }, 0);
  };
  link.addEventListener("pointerenter", play);
  link.addEventListener("focus", play);
  return () => {
    link.removeEventListener("pointerenter", play);
    link.removeEventListener("focus", play);
    tl?.kill();
  };
}

/** GNB가 화면에 나타나는 순간(Home은 첫 진입 로딩 화면이 끝나 HeroIntro가 GNB 투명도를 올리기 시작할 때) 재생한다 */
function whenNavShows(root: HTMLElement, header: HTMLElement, play: (delay: number) => void) {
  const intro = root.querySelector("[data-hero-intro]");
  if (intro?.getAttribute("data-hero-intro") !== "pending") {
    play(0.1);
    return () => {};
  }
  const mo = new MutationObserver(() => {
    mo.disconnect();
    play(0.3); // HeroIntro: 펼치기 시작 0.3초 뒤부터 GNB가 서서히 나타난다
  });
  mo.observe(header, { attributes: true, attributeFilter: ["style"] });
  mo.observe(intro, { attributes: true, attributeFilter: ["data-hero-intro"] });
  return () => mo.disconnect();
}

/** 페이지가 받는 도구 — setup은 만들 때마다(처음·창 폭이 바뀔 때) 한 번 불리고, 떠나거나 다시 만들 때 undo가 모두 되돌린다 */
export type V2Kit = {
  root: HTMLElement;
  /** 창 폭이 바뀌어 다시 만드는 중 — 등장 모션 없이 바로 제자리 */
  instant: boolean;
  /** 글자 나누기(되돌리기는 알아서) */
  split: (el: HTMLElement, mode: SplitMode) => Char[];
  /** 큰 제목 글자 스프링(anchor: 위치를 재는 요소) */
  rise: (anchor: HTMLElement, chars: Char[]) => void;
  /** 떠나거나 다시 만들 때 할 일 */
  undo: (fn: () => void) => void;
  /** 매 프레임 — 스크롤 위치(Lenis), 지난 시간(초, 만든 직후 첫 호출은 0), 지금 시각(초, gsap.ticker.time) */
  frame: (fn: (scroll: number, dt: number, time: number) => void) => void;
  /** 위치 재기(만든 직후·크기가 바뀔 때) */
  measure: (fn: () => void) => void;
};
export type V2Setup = (kit: V2Kit) => void;

export function startMotion(root: HTMLElement, lenisScroll: () => number | undefined, setup: V2Setup) {
  const header = document.querySelector("header");
  // 이 페이지가 화면에 있는 동안만 켜는 표시(motion-v2.css GNB). 다른 페이지로 가도 이 페이지 DOM은 숨긴 채 남아 있어
  // (Next.js Activity) [data-motion-v2]가 있는지로는 고를 수 없다
  document.documentElement.toggleAttribute("data-motion-v2-on", true);
  // 떠난 뒤 표시(data-v2-off) — 숨은 채 남은 이 페이지 DOM을 CSS가 고를 수 있게(/about-v2 GNB 첫 그림 숨김). 돌아오면 지운다
  root.removeAttribute("data-v2-off");

  let undo: (() => void)[] = [];
  let tweened: Element[] = [];
  let rises: Rise[] = [];
  let frames: ((scroll: number, dt: number, time: number) => void)[] = [];
  let measures: (() => void)[] = [];
  let vh = window.innerHeight;
  let dirty = true;

  const riseTo = (r: Rise, i: number, show: boolean, instant: boolean) => {
    r.shown[i] = show;
    const vars = show ? { yPercent: 0, scaleY: 1, opacity: 1 } : { yPercent: RISE.y, scaleY: RISE.sy, opacity: 0 };
    if (instant) {
      gsap.set(r.moves[i], { ...vars, overwrite: true });
      return;
    }
    // 반대 방향 차례는 비운다(내려가다 다시 올라올 때 앞서 쌓인 차례를 기다리지 않게)
    const now = gsap.ticker.time;
    if (show) {
      r.outQ.next = Math.min(r.outQ.next, now);
      gsap.to(r.moves[i], { ...vars, duration: RISE.dur, ease: spring, delay: wait(r.inQ, STAGGER), overwrite: true });
    } else {
      r.inQ.next = Math.min(r.inQ.next, now);
      gsap.to(r.moves[i], { ...vars, duration: OUT, ease: "quad.out", delay: wait(r.outQ, STAGGER), overwrite: true });
    }
  };

  /** 스크롤 위치로 보일 글자를 정한다(위치에 묶임 — 시간으로 정하지 않는다) */
  const update = (scroll: number, instant = false) => {
    const at = scroll + vh * START;
    for (const r of rises) {
      const t = Math.min(1, Math.max(0, (at - r.top) / (vh * RISE_SPAN)));
      const n = r.moves.length;
      const want = (i: number) => t > (i / Math.max(1, n - 1)) * 0.8; // 글자 차례: 진행도 0 ~ 0.8에 고르게
      for (let i = 0; i < n; i++) if (want(i) && !r.shown[i]) riseTo(r, i, true, instant);
      for (let i = n - 1; i >= 0; i--) if (!want(i) && r.shown[i]) riseTo(r, i, false, instant);
    }
  };

  /** 제목의 문서 위치를 잰다(움직이는 글자가 아닌 제목을 재서 모션 중에도 같은 값). 페이지 쪽 재기도 함께 */
  const measure = () => {
    vh = window.innerHeight;
    const sy = window.scrollY;
    for (const r of rises) r.top = r.anchor.getBoundingClientRect().top + sy;
    measures.forEach((f) => f());
    dirty = true;
  };

  const build = (instant: boolean) => {
    const split = (el: HTMLElement, mode: SplitMode) => {
      const s = splitChars(el, mode);
      undo.push(s.restore);
      tweened.push(...s.chars.flatMap((c) => [c.move, ...(c.a && c.b ? [c.a, c.b] : [])]));
      return s.chars;
    };

    // 1) GNB 메뉴 글자 굴리기
    const nav = header ? Array.from(header.querySelectorAll<HTMLElement>("nav a")) : [];
    const navChars = nav.flatMap((link) => {
      const chars = split(link, "roll");
      undo.push(roll(link, chars));
      return chars;
    });

    // 2) GNB 메뉴 첫 등장(창 크기가 바뀌어 다시 나눌 때는 그대로 보인다)
    if (header && !instant) {
      const moves = navChars.map((c) => c.move);
      gsap.set(moves, { yPercent: ROLL, scaleY: 1.3, transformOrigin: "50% 100%" });
      undo.push(
        whenNavShows(root, header, (delay) =>
          gsap.to(moves, { yPercent: 0, scaleY: 1, duration: IN, ease: "back.out(1.7)", stagger: 0.015, delay }),
        ),
      );
    }

    // 3) 페이지마다 — 큰 제목 글자 스프링·사진 모션
    const rise = (anchor: HTMLElement, chars: Char[]) => {
      const moves = chars.map((c) => c.move);
      gsap.set(moves, { yPercent: RISE.y, scaleY: RISE.sy, opacity: 0, transformOrigin: "50% 100%" });
      rises.push({ anchor, moves, shown: moves.map(() => false), top: 0, inQ: { next: 0 }, outQ: { next: 0 } });
    };
    setup({
      root,
      instant,
      split,
      rise,
      undo: (fn) => undo.push(fn),
      frame: (fn) => frames.push(fn),
      measure: (fn) => measures.push(fn),
    });

    measure();
    const scroll = lenisScroll() ?? window.scrollY;
    update(scroll, instant);
    frames.forEach((f) => f(scroll, 0, gsap.ticker.time)); // 첫 그림 전에 처음 모양을 그린다
    dirty = false;
  };

  const teardown = () => {
    gsap.killTweensOf(tweened);
    undo.reverse().forEach((f) => f());
    undo = [];
    tweened = [];
    rises = [];
    frames = [];
    measures = [];
  };

  // Lenis가 없을 때(생기기 전)는 기본 스크롤 위치를 쓴다 — 매 프레임 window.scrollY를 읽지 않게 스크롤 때만 받아 둔다
  let nativeScroll = window.scrollY;
  const onScroll = () => (nativeScroll = window.scrollY);
  window.addEventListener("scroll", onScroll, { passive: true });

  let last = NaN;
  const tick = (time: number, deltaMs: number) => {
    const scroll = lenisScroll() ?? nativeScroll;
    if (dirty || scroll !== last) update(scroll);
    dirty = false;
    last = scroll;
    for (const f of frames) f(scroll, deltaMs / 1000, time);
  };

  // 글꼴이 다 온 뒤 나눈다(글자 폭·줄바꿈이 확정된 뒤). 창 폭이 바뀌면 다시 나누고(줄이 바뀜), 높이만 바뀌면 다시 잰다
  let alive = true;
  let started = false;
  document.fonts.ready.then(() => {
    if (!alive) return;
    build(false);
    started = true;
    gsap.ticker.add(tick);
  });
  let width = window.innerWidth;
  let timer = 0;
  const onResize = () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      if (!started) return;
      if (window.innerWidth === width) return measure();
      width = window.innerWidth;
      teardown();
      build(true);
    }, 200);
  };
  window.addEventListener("resize", onResize);
  const main = document.querySelector("main");
  const ro = new ResizeObserver(() => started && measure());
  if (main) ro.observe(main);

  return () => {
    alive = false;
    gsap.ticker.remove(tick);
    window.clearTimeout(timer);
    window.removeEventListener("resize", onResize);
    window.removeEventListener("scroll", onScroll);
    ro.disconnect();
    root.toggleAttribute("data-v2-off", true);
    teardown();
    document.documentElement.removeAttribute("data-motion-v2-on");
  };
}
