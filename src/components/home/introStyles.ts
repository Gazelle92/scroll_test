import { gsap } from "gsap";

/**
 * 히어로 인트로(로딩 → 카드 펼침) 스타일 — 모션 시안 페이지(/1 ~ /8)에서 고른다(주소 ?intro=1~4, 고객 피드백 12/15).
 * 1 기존 · 2 3D(입체, 자체 설계) · 3 Spyker 커튼(+흰 로고) · 4 premotio 카운터. (Bulletproof 양옆 글자안은 12/15 제외)
 * 실제 Home(/)은 언제나 1. HeroIntro가 로딩을 시작할 때 한 번 읽는다(첫 HTML은 모두 같은 주황 상자).
 */
export type IntroStyle = 1 | 2 | 3 | 4;

export const INTRO_STYLES: { id: IntroStyle; name: string; ref?: { name: string; url: string } }[] = [
  { id: 1, name: "기존" },
  { id: 2, name: "3D" },
  { id: 3, name: "Curtain", ref: { name: "spykercars.com", url: "https://spykercars.com/" } },
  { id: 4, name: "Counter", ref: { name: "premotio.com", url: "https://premotio.com/" } },
];

/** 주소의 ?intro= 값(1~4)이 있으면 그것, 없으면 fallback */
export function readIntroStyle(fallback: IntroStyle): IntroStyle {
  if (typeof window === "undefined") return fallback;
  const n = Number(new URLSearchParams(window.location.search).get("intro"));
  return n >= 1 && n <= 4 ? (n as IntroStyle) : fallback;
}

/** 3D: 카드 무대가 뒤로 젖혀진 자세 → 정면 */
const STAGE_3D = { transformPerspective: 1400, rotateX: 38, rotateY: -18, scale: 0.62, transformOrigin: "50% 60%" };
const STAGE_FLAT = { rotateX: 0, rotateY: 0, scale: 1 };

type Parts = { root: HTMLElement; cards: HTMLElement; loader: HTMLElement; box: HTMLElement; paper: HTMLCanvasElement; canvas: HTMLElement };

/**
 * 로딩 단계 동작. HeroIntro가 로딩을 시작할 때 만든다.
 * - grow: 로딩 상자 커지기 키프레임·곡선(합성 스레드 애니메이션)
 * - onCut: 사진이 바뀌는 박자 / onProgress: 매 프레임 진행률(0~1)
 * - spread: 펼치는 순간 타임라인에 장면을 더한다(unfold(at, burst) = 카드 펼치기 시작 시각, burst면 터지듯 빠르게). 로딩 상자 숨기기도 여기서
 * - headerAt: GNB가 나타나기 시작하는 시각
 */
export function introLoading(style: IntroStyle, parts: Parts, LOAD_FROM: number, LOAD_TO: number) {
  const { root, cards, loader, box, paper, canvas } = parts;
  // 움직이는 건 카드 무대 안쪽(cards는 CSS translate로 세로 가운데 정렬 — 여기에 transform을 걸었다 지우면 정렬이 풀려
  // 카드가 화면 아래로 내려가 멈췄다). cards에는 투명도만(펼치기 unfold) 건다
  const stage = cards.firstElementChild as HTMLElement;
  const made: HTMLElement[] = [];
  const add = (el: HTMLElement) => (root.append(el), made.push(el), el);
  const cleanup = () => made.forEach((el) => el.remove());

  let grow: { keyframes: Keyframe[]; easing: string } = {
    keyframes: [{ transform: `scale(${LOAD_FROM})` }, { transform: `scale(${LOAD_TO})` }],
    easing: "linear",
  };
  let onCut: (k: number) => void = () => {};
  let onProgress: (p: number) => void = () => {};
  let headerAt = 0.3;
  let spread = (tl: gsap.core.Timeline, unfold: (at: number, burst?: boolean) => void) => {
    tl.set(loader, { autoAlpha: 0 }, 0.05);
    unfold(0);
  };

  if (style === 2) {
    // 3D — 누운 상자가 커지며 정면으로 선다, 박자마다 튐, 펼칠 때 무대가 넘어오며 번쩍
    (box.parentElement as HTMLElement).style.perspective = "1200px";
    box.style.boxShadow = "0 60px 140px rgb(0 0 0 / 0.65)";
    box.style.transform = `scale(${LOAD_FROM}) rotateX(24deg) rotateY(-32deg)`;
    grow = {
      keyframes: [{ transform: `scale(${LOAD_FROM}) rotateX(24deg) rotateY(-32deg)` }, { transform: `scale(${LOAD_TO}) rotateX(0deg) rotateY(0deg)` }],
      easing: "cubic-bezier(0.3, 0, 0.2, 1)",
    };
    onCut = (k) =>
      void paper.animate([{ transform: `scale(1.18) rotate(${k % 2 ? 4 : -4}deg)` }, { transform: "scale(1) rotate(0deg)" }], {
        duration: 240,
        easing: "cubic-bezier(0.2, 0.9, 0.3, 1)",
      });
    spread = (tl, unfold) => {
      // "팡" — 젖혀진 무대가 0.3초 만에 정면으로 튀어나오며 1.15배로 터졌다가 탄성 있게 1배로, 카드는 한꺼번에 빠르게 펼쳐진다.
      // 터지는 순간 화면이 하얗게 번쩍이고 히어로가 짧게 흔들린다
      tl.set(loader, { autoAlpha: 0 }, 0.05);
      unfold(0, true);
      tl.fromTo(stage, { ...STAGE_3D }, { rotateX: 0, rotateY: 0, scale: 1.15, duration: 0.3, ease: "expo.out" }, 0);
      tl.to(stage, { scale: 1, duration: 1.1, ease: "elastic.out(1, 0.45)", clearProps: "transform" }, 0.3);
      tl.fromTo(canvas, { filter: "brightness(3.2) saturate(1.6)" }, { filter: "brightness(1) saturate(1)", duration: 0.7, ease: "expo.out", clearProps: "filter" }, 0);
      tl.fromTo(root, { x: 0, y: 0 }, { keyframes: { x: [0, -14, 11, -7, 4, 0], y: [0, 9, -7, 4, -2, 0] }, duration: 0.45, ease: "none", clearProps: "transform" }, 0.02);
    };
  }

  if (style === 3) {
    // Spyker 커튼 — 로딩이 끝나면 검정 패널이 아래에서 올라와 화면을 덮고, 그 뒤에서 카드가 펼쳐진 채 패널이 위로 빠져나간다.
    // 패널 위에는 사이트 흰색 로고가 화면 가운데에 고정돼 있다(패널이 움직여도 로고는 제자리 — 패널이 지나가는 만큼만 보인다)
    const panel = add(document.createElement("div"));
    panel.style.cssText = "position:absolute;inset:0;background:#000;z-index:30;pointer-events:none;overflow:hidden";
    const hold = document.createElement("div"); // 패널과 반대로 움직여 화면에 고정
    hold.style.cssText = "position:absolute;inset:0;display:flex;align-items:center;justify-content:center";
    const logo = document.createElement("span");
    logo.className = "logo";
    logo.setAttribute("aria-hidden", "true");
    logo.style.cssText = "width:clamp(140px,16vw,300px);color:#fff";
    hold.append(logo);
    panel.append(hold);
    const sync = () => gsap.set(hold, { yPercent: -Number(gsap.getProperty(panel, "yPercent")) });
    gsap.set(panel, { yPercent: 100 }); // GSAP으로만 움직인다(CSS transform을 같이 쓰면 위치가 겹쳐 더해진다)
    sync();
    gsap.set(logo, { scale: 0.8, opacity: 0 });
    headerAt = 1.5;
    spread = (tl, unfold) => {
      tl.fromTo(panel, { yPercent: 100 }, { yPercent: 0, duration: 0.75, ease: "expo.inOut", onUpdate: sync }, 0);
      tl.to(logo, { scale: 1, opacity: 1, duration: 0.8, ease: "expo.out" }, 0.35);
      tl.set(loader, { autoAlpha: 0 }, 0.75);
      unfold(0.9); // 패널이 화면을 다 덮은 뒤 카드를 켠다
      tl.fromTo(stage, { scale: 1.25 }, { scale: 1, duration: 1.6, ease: "expo.out", clearProps: "transform" }, 1.15);
      tl.to(panel, { yPercent: -100, duration: 1, ease: "expo.inOut", onUpdate: sync }, 1.15);
      tl.call(cleanup, [], 2.3);
    };
  }

  /** 로딩 상자의 지금 자리(무대 기준 px, 커지는 중인 크기 포함) */
  const boxRect = () => {
    const r = root.getBoundingClientRect();
    const b = box.getBoundingClientRect();
    return { l: b.left - r.left, t: b.top - r.top, r: b.right - r.left, b: b.bottom - r.top, w: b.width, h: b.height };
  };

  if (style === 4) {
    // premotio 카운터 — 로딩 상자 바로 아래 가운데에 숫자+%가 붙어 따라다니며, 자리마다 위로 굴러 오른다(0~100).
    // 로딩 상자는 가운데 가는 틈에서 위아래로 열린다. 다 차면 숫자가 위로 빠지고 카드가 상자 자리에서 그대로 이어 펼쳐진다
    const counter = add(document.createElement("div"));
    counter.setAttribute("aria-hidden", "true");
    counter.className = "font-display";
    counter.style.cssText =
      "position:absolute;left:0;top:0;z-index:30;display:flex;color:#fff;font-size:clamp(22px,2.4vw,40px);line-height:1;font-variant-numeric:tabular-nums;pointer-events:none;will-change:transform";
    const slots = [0, 1, 2].map(() => {
      const slot = document.createElement("span");
      slot.style.cssText = "display:inline-block;height:1em;overflow:hidden";
      const col = document.createElement("span");
      col.style.cssText = "display:flex;flex-direction:column;transition:transform 0.55s cubic-bezier(0.2,0.9,0.2,1)";
      for (let d = 0; d <= 9; d++) {
        const n = document.createElement("span");
        n.textContent = String(d);
        n.style.height = "1em";
        col.append(n);
      }
      slot.append(col);
      counter.append(slot);
      return { slot, col };
    });
    slots[0].slot.style.display = "none";
    const sign = document.createElement("span");
    sign.textContent = "%";
    sign.style.marginLeft = "0.08em";
    counter.append(sign);
    box.style.clipPath = "inset(50% 0 50% 0)";
    let last = -1;
    onProgress = (p) => {
      box.style.clipPath = `inset(${(1 - p) * 46}% 0 ${(1 - p) * 46}% 0)`;
      const r = boxRect();
      gsap.set(counter, { x: r.l + r.w / 2 - counter.offsetWidth / 2, y: r.b + Math.max(12, r.h * 0.08) });
      const v = Math.min(100, Math.floor(p * 100));
      if (v === last) return;
      last = v;
      const digits = [Math.floor(v / 100), Math.floor(v / 10) % 10, v % 10];
      slots.forEach(({ col }, i) => (col.style.transform = `translateY(${-digits[i]}em)`));
      slots[0].slot.style.display = v >= 100 ? "" : "none";
    };
    headerAt = 0.5;
    spread = (tl, unfold) => {
      onProgress(1);
      // 로딩 상자 → 같은 자리·크기의 카드로 바로 이어받는다(다른 인트로와 같은 박자). 숫자는 위로 굴러 빠진다
      tl.set(loader, { autoAlpha: 0 }, 0.05);
      tl.to(counter, { yPercent: -150, autoAlpha: 0, duration: 0.5, ease: "expo.in" }, 0);
      unfold(0);
      tl.call(cleanup, [], 0.6);
    };
  }

  return { grow, onCut, onProgress, spread, cleanup, headerAt };
}

/** 사이트 안 이동으로 로딩을 건너뛸 때 카드 무대 등장(스타일 1은 없음) */
export function introSkipEntrance(style: IntroStyle, cards: HTMLElement, root: HTMLElement) {
  const stage = cards.firstElementChild as HTMLElement; // cards 자체는 CSS translate 정렬 — 건드리지 않는다
  if (style === 2) gsap.fromTo(stage, { ...STAGE_3D }, { ...STAGE_FLAT, duration: 1.4, ease: "back.out(1.3)", clearProps: "transform" });
  if (style === 3) {
    // 로딩 때와 같은 검정 패널 + 화면 가운데 고정 흰 로고가 잠깐 보였다가 패널과 함께 위로 걷힌다
    const panel = document.createElement("div");
    panel.style.cssText = "position:absolute;inset:0;background:#000;z-index:30;pointer-events:none;overflow:hidden";
    panel.innerHTML =
      '<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center"><span class="logo" aria-hidden="true" style="width:clamp(140px,16vw,300px);color:#fff"></span></div>';
    const hold = panel.firstElementChild as HTMLElement;
    root.append(panel);
    gsap.to(panel, {
      yPercent: -100,
      duration: 1,
      ease: "expo.inOut",
      delay: 0.35,
      onUpdate: () => gsap.set(hold, { yPercent: -Number(gsap.getProperty(panel, "yPercent")) }),
      onComplete: () => panel.remove(),
    });
    gsap.fromTo(stage, { scale: 1.25 }, { scale: 1, duration: 1.6, ease: "expo.out", clearProps: "transform" });
  }
  if (style === 4) gsap.fromTo(stage, { y: "12vh", skewY: 6, scale: 0.92 }, { y: 0, skewY: 0, scale: 1, duration: 1.3, ease: "expo.out", clearProps: "transform" });
}
