import { gsap, ScrollTrigger } from "./kit";

/**
 * 쇼릴 영상 상자([data-spread]) 위의 화려한 효과 — 모션 시안 /2 ~ /8에 하나씩(고객 요청 12/15).
 * 효과 층은 상자 안에 절대 위치로 겹치고(pointer-events 없음 — 재생 버튼 그대로), 떠날 때 모두 걷는다.
 * 화면에 들어올 때 재생, 위로 돌아가 시작선 아래로 내려가면 처음 상태로 되돌려 다시 볼 수 있다.
 */
type Undo = (fn: () => void) => void;

function layer(reel: HTMLElement, undo: Undo, css: string) {
  const el = document.createElement("div");
  el.setAttribute("aria-hidden", "true");
  el.style.cssText = `position:absolute;inset:0;pointer-events:none;z-index:3;${css}`;
  reel.append(el);
  undo(() => el.remove());
  return el;
}

function onEnter(trigger: Element, play: () => void, reset: () => void, start = "top 70%") {
  ScrollTrigger.create({ trigger, start, onEnter: play, onLeaveBack: reset });
}

/** 빛 줄기(글레어)가 대각선으로 한 번 훑고 지나간다 + 마우스를 따라 상자가 3D로 기울고 빛 반사가 따라온다 — /2 */
export function glareTilt(reel: HTMLElement, undo: Undo) {
  const glare = layer(
    reel,
    undo,
    "background:linear-gradient(105deg,transparent 35%,rgb(255 255 255 / 0.55) 48%,rgb(255 180 120 / 0.35) 52%,transparent 65%);mix-blend-mode:screen;transform:translateX(-120%)",
  );
  const sheen = layer(reel, undo, "opacity:0;mix-blend-mode:soft-light;transition:opacity .4s");
  onEnter(
    reel,
    () => gsap.fromTo(glare, { xPercent: -120 }, { xPercent: 120, duration: 1.4, ease: "power2.inOut", delay: 0.5 }),
    () => gsap.set(glare, { xPercent: -120 }),
    "top 60%",
  );
  const parent = reel.parentElement!;
  const prev = parent.style.perspective;
  parent.style.perspective = "1400px";
  undo(() => (parent.style.perspective = prev));
  const rx = gsap.quickTo(reel, "rotateX", { duration: 0.8, ease: "power3.out" });
  const ry = gsap.quickTo(reel, "rotateY", { duration: 0.8, ease: "power3.out" });
  const move = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    const r = reel.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    rx(-y * 10);
    ry(x * 12);
    sheen.style.opacity = "1";
    sheen.style.background = `radial-gradient(circle at ${(x + 0.5) * 100}% ${(y + 0.5) * 100}%, rgb(255 255 255 / 0.6), transparent 45%)`;
  };
  const leave = () => {
    rx(0);
    ry(0);
    sheen.style.opacity = "0";
  };
  reel.addEventListener("pointermove", move);
  reel.addEventListener("pointerleave", leave);
  undo(() => {
    reel.removeEventListener("pointermove", move);
    reel.removeEventListener("pointerleave", leave);
  });
}

/** 다 열리는 순간 RGB가 갈라지며 지직거리는 글리치(0.6초) + 가로 찢김 줄 — /3 */
export function glitchBurst(reel: HTMLElement, undo: Undo) {
  const bars = Array.from({ length: 5 }, () =>
    layer(reel, undo, "inset:auto 0 auto 0;height:6%;background:rgb(255 80 20 / 0.85);mix-blend-mode:difference;opacity:0"),
  );
  const burst = () => {
    const tl = gsap.timeline();
    for (let i = 0; i < 9; i++) {
      const dx = gsap.utils.random(-14, 14);
      tl.set(reel, { filter: `drop-shadow(${dx}px 0 0 rgb(255 0 60 / 0.85)) drop-shadow(${-dx}px 0 0 rgb(0 220 255 / 0.85))`, x: dx / 3 }, i * 0.06);
      bars.forEach((b) => tl.set(b, { top: `${gsap.utils.random(0, 94)}%`, opacity: Math.random() > 0.5 ? 1 : 0, xPercent: gsap.utils.random(-20, 20) }, i * 0.06));
    }
    tl.set(reel, { filter: "none", x: 0 }, 0.6).set(bars, { opacity: 0 }, 0.6);
  };
  onEnter(reel, () => gsap.delayedCall(0.9, burst), () => gsap.set(reel, { filter: "none", x: 0 }), "top 60%");
  undo(() => gsap.set(reel, { clearProps: "filter,x" }));
}

/** 마우스를 따라 빛 반사가 움직이고, 상자 가장자리에 주황 네온 테두리가 스크롤 빠르기만큼 밝아진다 — /4 */
export function neonSheen(reel: HTMLElement, undo: Undo, frame: (fn: (scroll: number, dt: number) => void) => void) {
  const sheen = layer(reel, undo, "opacity:0;mix-blend-mode:screen;transition:opacity .4s");
  const ring = layer(reel, undo, "box-shadow:inset 0 0 0 2px rgb(255 77 0 / 0), 0 0 0 rgb(255 77 0 / 0)");
  const move = (e: PointerEvent) => {
    const r = reel.getBoundingClientRect();
    sheen.style.opacity = "1";
    sheen.style.background = `radial-gradient(circle at ${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%, rgb(255 140 60 / 0.55), transparent 40%)`;
  };
  const leave = () => (sheen.style.opacity = "0");
  reel.addEventListener("pointermove", move);
  reel.addEventListener("pointerleave", leave);
  undo(() => {
    reel.removeEventListener("pointermove", move);
    reel.removeEventListener("pointerleave", leave);
  });
  let prev = NaN;
  let glow = 0;
  frame((scroll, dt) => {
    if (!(dt > 0)) return;
    const v = Number.isNaN(prev) ? 0 : Math.abs(scroll - prev) / dt;
    prev = scroll;
    glow += (Math.min(1, v / 2500) - glow) * (1 - Math.exp(-dt / 0.15));
    ring.style.boxShadow = `inset 0 0 0 ${2 + glow * 4}px rgb(255 77 0 / ${glow.toFixed(3)}), 0 0 ${glow * 80}px rgb(255 77 0 / ${(glow * 0.8).toFixed(3)})`;
  });
}

/** 가로 블라인드 8장이 위에서부터 차례로 접히며 영상이 드러난다(건축 루버) — /5 */
export function blinds(reel: HTMLElement, undo: Undo) {
  const wrap = layer(reel, undo, "display:flex;flex-direction:column");
  const slats = Array.from({ length: 8 }, () => {
    const s = document.createElement("div");
    s.style.cssText = "flex:1;background:#e5e5e5;transform-origin:50% 0%";
    wrap.append(s);
    return s;
  });
  const reset = () => gsap.set(slats, { scaleY: 1 });
  reset();
  onEnter(reel, () => gsap.to(slats, { scaleY: 0, duration: 0.9, ease: "power4.inOut", stagger: 0.07, delay: 0.3 }), reset, "top 75%");
}

/** 주황 → 검정 두 겹 패널이 아래에서 위로 차례로 쓸고 지나가며 영상이 드러난다(색 패널 와이프) — /6 */
export function colorWipe(reel: HTMLElement, undo: Undo) {
  const orange = layer(reel, undo, "background:var(--color-brand);transform-origin:50% 100%");
  const black = layer(reel, undo, "background:#0a0a0a;transform-origin:50% 100%");
  const reset = () => {
    gsap.set([orange, black], { scaleY: 0, transformOrigin: "50% 100%", autoAlpha: 1 });
    gsap.set(reel.querySelectorAll("video, img"), { autoAlpha: 0 });
  };
  reset();
  undo(() => gsap.set(reel.querySelectorAll("video, img"), { clearProps: "opacity,visibility" }));
  onEnter(
    reel,
    () =>
      gsap
        .timeline({ delay: 0.25 })
        .to(orange, { scaleY: 1, duration: 0.5, ease: "expo.in" })
        .to(black, { scaleY: 1, duration: 0.45, ease: "expo.in" }, 0.2)
        .set(reel.querySelectorAll("video, img"), { autoAlpha: 1 })
        .set([orange, black], { transformOrigin: "50% 0%" })
        .to(black, { scaleY: 0, duration: 0.7, ease: "expo.out" }, ">")
        .to(orange, { scaleY: 0, duration: 0.7, ease: "expo.out" }, "<0.08"),
    reset,
    "top 75%",
  );
}

/** 6×4 타일이 무작위 순서로 뒤집혀 사라지며 영상이 드러난다(그리드 플립) — /7 */
export function tileFlip(reel: HTMLElement, undo: Undo) {
  const wrap = layer(reel, undo, "display:grid;grid-template-columns:repeat(6,1fr);grid-template-rows:repeat(4,1fr);perspective:900px");
  const tiles = Array.from({ length: 24 }, () => {
    const t = document.createElement("div");
    t.style.cssText = "background:#111;border:1px solid rgb(255 77 0 / 0.35);backface-visibility:hidden";
    wrap.append(t);
    return t;
  });
  const reset = () => gsap.set(tiles, { rotateX: 0, autoAlpha: 1 });
  reset();
  onEnter(
    reel,
    () => gsap.to(tiles, { rotateX: -100, autoAlpha: 0, duration: 0.8, ease: "power3.in", stagger: { each: 0.035, from: "random" }, delay: 0.4 }),
    reset,
    "top 55%",
  );
}

/** 열리고 나면 주황 빛 번짐(라이트 릭)이 대각선으로 흘러 지나가고, 영상 안쪽이 마우스 반대로 살짝 움직인다(패럴럭스) — /8 */
export function lightLeak(reel: HTMLElement, undo: Undo) {
  const leak = layer(
    reel,
    undo,
    "background:radial-gradient(60% 80% at 50% 50%, rgb(255 110 30 / 0.75), rgb(255 60 0 / 0.25) 40%, transparent 70%);mix-blend-mode:screen;opacity:0",
  );
  const reset = () => gsap.set(leak, { xPercent: -80, yPercent: 30, opacity: 0, scale: 1.4 });
  reset();
  onEnter(
    reel,
    () =>
      gsap
        .timeline({ delay: 1.2 })
        .to(leak, { opacity: 1, duration: 0.4, ease: "power1.out" })
        .to(leak, { xPercent: 80, yPercent: -30, duration: 1.8, ease: "power1.inOut" }, 0)
        .to(leak, { opacity: 0, duration: 0.6, ease: "power1.in" }, 1.2),
    reset,
    "top 70%",
  );
  const media = reel.querySelector<HTMLElement>("video, img");
  if (!media) return;
  const mx = gsap.quickTo(media, "xPercent", { duration: 1, ease: "power3.out" });
  const my = gsap.quickTo(media, "yPercent", { duration: 1, ease: "power3.out" });
  const move = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    const r = reel.getBoundingClientRect();
    mx(-((e.clientX - r.left) / r.width - 0.5) * 4);
    my(-((e.clientY - r.top) / r.height - 0.5) * 4);
  };
  const leave = () => (mx(0), my(0));
  reel.addEventListener("pointermove", move);
  reel.addEventListener("pointerleave", leave);
  undo(() => {
    reel.removeEventListener("pointermove", move);
    reel.removeEventListener("pointerleave", leave);
  });
}
