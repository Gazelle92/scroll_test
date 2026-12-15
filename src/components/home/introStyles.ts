import { gsap } from "gsap";
import { heroStage } from "./tunnelStage";

/**
 * 히어로 인트로 스타일 — 모션 시안 페이지(/1 ~ /8)에서 고른다(주소 ?intro=1~5, 고객 피드백 12/15).
 * 모두 기존 틀 그대로다: 로딩(점점 빨라지는 컷) → 카드가 쫙 펼쳐짐 → 펼친 뒤 계속 흐름.
 *   1 기존
 *   2 Paper: 살짝 휜 단단한 종이 — 움직이면 가운데가 먼저 가고 꼭짓점이 살짝 뒤따라옴(premotio.com 참고)
 *   3 Wave: Paper + 늘 잔잔히 물결치는 천
 *   4 Count: 주황 막 없이 이미지 상자 + 화면 왼쪽 아래 굴러가는 큰 숫자(000→100)와 얇은 진행선
 *   5 Deal: 컷마다 앞 장이 뒤로 비스듬히 쌓여 덱이 되고, 펼칠 때 덱이 양옆으로 흩어지며 카드가 나온다(숫자 표시 없음)
 * 효과를 덧칠하지 않고 타이포·마스크·타이밍으로만 포인트를 준다(흑백 + 주황 포인트 톤 유지).
 * 실제 Home(/)은 언제나 1. 2·3의 종이 효과는 카드 셰이더(HeroTunnel)가 heroStage.paper를 보고 건다.
 */
export type IntroStyle = 1 | 2 | 3 | 4 | 5;

export const INTRO_STYLES: { id: IntroStyle; name: string; ref?: { name: string; url: string } }[] = [
  { id: 1, name: "기존" },
  { id: 2, name: "Paper", ref: { name: "premotio.com", url: "https://premotio.com/" } },
  { id: 3, name: "Wave", ref: { name: "premotio.com", url: "https://premotio.com/" } },
  { id: 4, name: "Count" },
  { id: 5, name: "Deal" },
];

/** 주소의 ?intro= 값(1~5)이 있으면 그것, 없으면 fallback */
export function readIntroStyle(fallback: IntroStyle): IntroStyle {
  if (typeof window === "undefined") return fallback;
  const n = Number(new URLSearchParams(window.location.search).get("intro"));
  return n >= 1 && n <= 5 ? (n as IntroStyle) : fallback;
}

/** 종이 효과 켜기(heroStage.paper) — 돌려주는 함수로 끈다(다른 페이지·실제 Home에 남지 않게) */
export function applyIntroStyle(style: IntroStyle) {
  heroStage.paper = style === 2 ? 1 : style === 3 ? 2 : 0;
  return () => {
    heroStage.paper = 0;
  };
}

/** loader: 로딩 상자를 감싼 층, box: 로딩 상자, paper: 상자 안 캔버스, root: 히어로 인트로 전체(absolute inset-0) */
type Parts = { loader: HTMLElement; box: HTMLElement; paper: HTMLCanvasElement; root: HTMLElement };

export type IntroLook = {
  grow: { keyframes: Keyframe[]; easing: string };
  /** 상자 위 주황 lighten 막(기존 로딩) */
  orange: boolean;
  onCut: (k: number) => void;
  onProgress: (p: number) => void;
  /** 상자에 이미지를 그린 뒤 불린다 — 지금 이미지 */
  draw: (img: CanvasImageSource | undefined, p: number) => void;
  spread: (tl: gsap.core.Timeline, unfold: (at: number) => void) => void;
  cleanup: () => void;
  headerAt: number;
};

/** 로딩 단계 동작 — 1~3은 기존 그대로, 4·5는 각자 */
export function introLoading(style: IntroStyle, parts: Parts, LOAD_FROM: number, LOAD_TO: number): IntroLook {
  const base: IntroLook = {
    grow: { keyframes: [{ transform: `scale(${LOAD_FROM})` }, { transform: `scale(${LOAD_TO})` }], easing: "linear" },
    orange: true,
    onCut: () => {},
    onProgress: () => {},
    draw: () => {},
    spread: (tl, unfold) => {
      tl.set(parts.loader, { autoAlpha: 0 }, 0.05);
      unfold(0);
    },
    cleanup: () => {},
    headerAt: 0.3,
  };
  if (style === 4) return countLook(base, parts);
  if (style === 5) return dealLook(base, parts);
  return base;
}

/* ---------- 공통 ---------- */

/** 히어로 위에 덮는 층(클릭 막지 않음) */
function layer(root: HTMLElement, before?: Element) {
  const el = document.createElement("div");
  el.setAttribute("aria-hidden", "true");
  Object.assign(el.style, { position: "absolute", inset: "0", pointerEvents: "none", overflow: "hidden" });
  root.insertBefore(el, before ?? null);
  return el;
}

/** 사이트 제목 글꼴(font-display)의 실제 font-family */
function displayFont() {
  const probe = document.createElement("span");
  probe.className = "font-display";
  document.body.appendChild(probe);
  const fam = getComputedStyle(probe).fontFamily || "sans-serif";
  probe.remove();
  return fam;
}

/* ---------- 4 Count: 굴러가는 숫자 ---------- */

function countLook(base: IntroLook, { root, loader }: Parts): IntroLook {
  const fam = displayFont().replace(/"/g, "'"); // style 속성 안에 넣으므로 큰따옴표를 작은따옴표로
  const wrap = layer(root);
  const pad = "clamp(20px, 3vw, 48px)";
  Object.assign(wrap.style, { display: "flex", flexDirection: "column", justifyContent: "flex-end", padding: `0 ${pad} ${pad}`, color: "#fff" });
  wrap.innerHTML = `
    <div style="display:flex;flex-direction:row-reverse;align-items:flex-end;justify-content:space-between;gap:24px">
      <div data-label style="display:flex;flex-direction:column;align-items:flex-end;text-align:right;gap:4px;font-size:12px;letter-spacing:0.08em;line-height:1.2;padding-bottom:0.6em">
        <span style="display:block;overflow:hidden"><span data-m style="display:block">MEDIA ALT</span></span>
        <span style="display:block;overflow:hidden;color:rgba(255,255,255,0.55)"><span data-m style="display:block">LOADING</span></span>
      </div>
      <div data-num style="display:flex;font-family:${fam};font-weight:500;font-size:clamp(72px,15vw,240px);line-height:1;letter-spacing:-0.04em;font-variant-numeric:tabular-nums"></div>
    </div>
    <div style="position:relative;height:1px;margin-top:clamp(12px,1.4vw,20px);background:rgba(255,255,255,0.2)">
      <div data-fill style="position:absolute;left:0;top:-0.5px;height:2px;width:100%;background:#fff;transform:scaleX(0);transform-origin:left"></div>
    </div>`;
  const num = wrap.querySelector<HTMLElement>("[data-num]")!;
  const fill = wrap.querySelector<HTMLElement>("[data-fill]")!;
  // 세 자리 숫자 — 자리마다 0~9 세로 띠를 굴린다(바뀔 때 미끄러져 올라감)
  const strips: HTMLElement[] = [];
  const movers: HTMLElement[] = [];
  for (let d = 0; d < 3; d++) {
    const col = document.createElement("span");
    Object.assign(col.style, { display: "block", height: "1em", overflow: "hidden" });
    const mover = document.createElement("span");
    mover.style.display = "block";
    const strip = document.createElement("span");
    Object.assign(strip.style, { display: "flex", flexDirection: "column", transition: "transform 0.45s cubic-bezier(0.16,1,0.3,1)" });
    strip.innerHTML = Array.from({ length: 10 }, (_, n) => `<span style="display:block;height:1em">${n}</span>`).join("");
    mover.appendChild(strip);
    col.appendChild(mover);
    num.appendChild(col);
    strips.push(strip);
    movers.push(mover);
  }
  // 등장: 숫자·글자가 아래에서 올라온다
  const intro = gsap.fromTo([...movers, ...wrap.querySelectorAll("[data-m]")], { yPercent: 110 }, { yPercent: 0, duration: 1, ease: "expo.out", stagger: 0.05, delay: 0.1 });
  let shownN = -1;
  const show = (p: number) => {
    const n = Math.min(100, Math.round(p * 100));
    fill.style.transform = `scaleX(${p})`;
    if (n === shownN) return;
    shownN = n;
    const s = String(n).padStart(3, "0");
    strips.forEach((st, i) => (st.style.transform = `translateY(${-Number(s[i])}em)`));
  };

  return {
    ...base,
    orange: false,
    onProgress: show,
    spread: (tl, unfold) => {
      intro.kill();
      tl.set(loader, { autoAlpha: 0 }, 0.05);
      // 100을 찍어 한 박자 보여 준 뒤, 등장의 반대로 숫자·글자가 다시 아래로 내려가며 가려진다(뒷자리부터)
      show(1);
      tl.to(movers, { yPercent: 110, duration: 0.7, ease: "expo.inOut", stagger: { each: 0.05, from: "end" } }, 0.35);
      tl.to(wrap.querySelectorAll("[data-m]"), { yPercent: 110, duration: 0.6, ease: "expo.inOut", stagger: { each: 0.04, from: "end" } }, 0.35);
      tl.to(fill, { transformOrigin: "right", scaleX: 0, duration: 0.8, ease: "expo.inOut" }, 0.35);
      tl.to(fill.parentElement, { opacity: 0, duration: 0.4 }, 0.8);
      tl.call(() => (wrap.style.display = "none"), [], 1.3);
      unfold(0);
    },
    cleanup: () => {
      intro.kill();
      wrap.remove();
    },
    headerAt: 0.5,
  };
}

/* ---------- 5 Deal: 쌓이는 덱 ---------- */

function dealLook(base: IntroLook, { root, loader, box, paper }: Parts): IntroLook {
  const deck = layer(root, loader); // 상자 뒤에 깔린다
  box.style.boxShadow = "0 18px 50px rgba(0,0,0,0.55)";
  type Ghost = { el: HTMLElement; tw: gsap.core.Tween; dir: number };
  const ghosts: Ghost[] = [];
  let seed = 7;
  const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);

  // 덱 카드는 늘 지금 상자 크기·자리를 따라간다(상자가 서서히 커지므로)
  const place = () => {
    const r = box.getBoundingClientRect(), o = root.getBoundingClientRect();
    for (const g of ghosts) Object.assign(g.el.style, { left: `${r.left - o.left}px`, top: `${r.top - o.top}px`, width: `${r.width}px`, height: `${r.height}px` });
    return r;
  };

  return {
    ...base,
    orange: false,
    onCut: (k) => {
      if (k === 0 || !paper.width) return;
      // 바로 앞 장면을 떠서 덱 맨 위에 놓고, 비스듬히 밀려 쌓이게 한다(새 컷은 상자에서 그 위로)
      const el = document.createElement("div");
      Object.assign(el.style, { position: "absolute", boxShadow: "0 14px 40px rgba(0,0,0,0.5)", overflow: "hidden", background: "#111" });
      const snap = document.createElement("canvas");
      Object.assign(snap, { width: paper.width, height: paper.height });
      snap.getContext("2d")!.drawImage(paper, 0, 0);
      Object.assign(snap.style, { display: "block", width: "100%", height: "100%" });
      el.appendChild(snap);
      deck.appendChild(el);
      const r = place();
      const dir = rnd() < 0.5 ? -1 : 1;
      const tw = gsap.fromTo(
        el,
        { x: 0, y: 0, rotation: 0 },
        { x: dir * (0.04 + rnd() * 0.08) * r.width, y: (rnd() - 0.3) * 0.08 * r.height, rotation: dir * (2 + rnd() * 6), duration: 0.5, ease: "expo.out" },
      );
      ghosts.push({ el, tw, dir });
      while (ghosts.length > 5) {
        const old = ghosts.shift()!;
        old.tw.kill();
        old.el.remove();
      }
      place();
    },
    onProgress: () => {
      place();
    },
    spread: (tl, unfold) => {
      const w = window.innerWidth;
      tl.set(loader, { autoAlpha: 0 }, 0.05);
      ghosts.forEach((g, i) => {
        g.tw.kill();
        tl.to(g.el, { x: `+=${g.dir * w * (0.35 + i * 0.06)}`, rotation: `+=${g.dir * 10}`, opacity: 0, duration: 0.9, ease: "power3.out" }, 0.02 * (ghosts.length - i));
      });
      tl.call(() => (deck.style.display = "none"), [], 1.1);
      unfold(0);
    },
    cleanup: () => {
      ghosts.forEach((g) => g.tw.kill());
      deck.remove();
      box.style.boxShadow = "";
    },
  };
}
