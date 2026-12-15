import { gsap } from "gsap";
import { heroStage } from "./tunnelStage";

/**
 * 히어로 인트로 스타일 — 모션 시안 페이지(/1 ~ /8)에서 고른다(주소 ?intro=1~6, 고객 피드백 12/15).
 * 모두 기존 틀 그대로다: 로딩(점점 빨라지는 컷) → 카드가 쫙 펼쳐짐 → 펼친 뒤 계속 흐름.
 *   1 기존
 *   2 Paper: 살짝 휜 단단한 종이 — 움직이면 가운데가 먼저 가고 꼭짓점이 살짝 뒤따라옴(premotio.com 참고)
 *   3 Wave: Paper + 늘 잔잔히 물결치는 천
 *   4 Deal: 컷마다 앞 장이 뒤로 비스듬히 쌓여 덱이 되고, 펼칠 때 덱이 양옆으로 흩어지며 카드가 나온다(숫자 표시 없음)
 *   5 Flutter: 펼칠 때 카드가 종이 흩날리듯 — 판째로 비스듬히 기운 채 멀리서 앞으로 미끄러지듯 날아와 한 번에 펴지며 제자리에 앉는다(물결·출렁임 없음, 이후 Paper).
 *      양옆 10장씩 날리고, 보이는 9장 밖의 카드는 화면 밖으로 날아가 사라진다
 *   6 Scatter: 5와 같고, 화면 밖으로 날아가는 카드가 일직선이 아니라 위아래로 들쭉날쭉 흩어지며 사라진다
 * 효과를 덧칠하지 않고 타이포·마스크·타이밍으로만 포인트를 준다(흑백 + 주황 포인트 톤 유지).
 * 실제 Home(/)은 언제나 1. 2·3의 종이 효과는 카드 셰이더(HeroTunnel)가 heroStage.paper를 보고 건다.
 */
export type IntroStyle = 1 | 2 | 3 | 4 | 5 | 6;

export const INTRO_STYLES: { id: IntroStyle; name: string; ref?: { name: string; url: string } }[] = [
  { id: 1, name: "기존" },
  { id: 2, name: "Paper", ref: { name: "premotio.com", url: "https://premotio.com/" } },
  { id: 3, name: "Wave", ref: { name: "premotio.com", url: "https://premotio.com/" } },
  { id: 4, name: "Deal" },
  { id: 5, name: "Flutter" },
  { id: 6, name: "Scatter" },
];

/** 주소의 ?intro= 값(1~6)이 있으면 그것, 없으면 fallback */
export function readIntroStyle(fallback: IntroStyle): IntroStyle {
  if (typeof window === "undefined") return fallback;
  const n = Number(new URLSearchParams(window.location.search).get("intro"));
  return n >= 1 && n <= 6 ? (n as IntroStyle) : fallback;
}

/** 종이 효과 켜기(heroStage.paper) — 돌려주는 함수로 끈다(다른 페이지·실제 Home에 남지 않게) */
export function applyIntroStyle(style: IntroStyle) {
  heroStage.paper = style === 2 || style >= 5 ? 1 : style === 3 ? 2 : 0;
  heroStage.flutter = style >= 5 ? 1 : 0;
  heroStage.scatter = style === 6 ? 1 : 0;
  return () => {
    heroStage.scatter = 0;
    heroStage.paper = 0;
    heroStage.flutter = 0;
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
  /** 펼침 길이 배율·가운데 카드 함께 출발(HeroIntro unfoldCards) */
  spreadOpts?: { scale?: number; centerWithAll?: boolean };
};

/** 로딩 단계 동작 — 1~3·5·6은 기존 그대로, 4는 덱 */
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
  if (style === 4) return dealLook(base, parts);
  // 5 Flutter: 펼침을 2배로 길게, 가운데 카드도 처음부터 함께 천천히(고객 피드백 12/15)
  if (style === 5 || style === 6) return { ...base, spreadOpts: { scale: 2, centerWithAll: true } };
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


/* ---------- 4 Deal: 쌓이는 덱 ---------- */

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
