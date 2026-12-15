"use client";

import { useLenis } from "lenis/react";
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { variants } from "@/data/variants";
import { gsap, refreshWhenSettled, ScrollTrigger, setLerp } from "./kit";
import { FX_EVENT, readFx, reelCanvas } from "./reelCanvas";
import { RefCredit } from "./RefCredit";

export type VariantKit = {
  root: HTMLElement;
  /** 떠날 때 되돌릴 일 */
  undo: (fn: () => void) => void;
  /** 매 프레임 — 스크롤 위치(Lenis 부드러운 값), 지난 시간(초) */
  frame: (fn: (scroll: number, dt: number) => void) => void;
  /** 쇼릴 캔버스 효과 번호(?fx=1~5, 0 = 없음) — 있으면 시안 자체의 쇼릴 효과(reelFx)는 쓰지 않는다 */
  fx: number;
};
export type VariantSetup = (kit: VariantKit) => void;

const REDUCED = "(prefers-reduced-motion: reduce)";
const subscribeReduced = (cb: () => void) => {
  const mq = matchMedia(REDUCED);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};

/**
 * 모션 시안(/1 ~ /4) 페이지 감싸개 — 화면 배치는 Home과 똑같고(HomeSections 그대로) 모션만 다르다. — [data-variant] 안에서만 setup이 모션을 건다. 우측 하단에 참고 사이트 상자(RefCredit).
 * lerp: 이 시안에서만 바꾸는 Lenis 부드러움(작을수록 길게 미끄러짐. 사이트 기본 0.1) — 떠나면 원래대로.
 * 동작 줄이기 설정이면 모션 없이 제자리(setup을 부르지 않는다 — 숨김 모양도 JS가 걸므로 글자는 그대로 보인다).
 */
export function VariantShell({
  id,
  setup,
  lerp,
  own = true,
  children,
}: {
  id: string;
  setup: VariantSetup;
  lerp?: number;
  /** 화면 진입 모션을 이 시안이 모두 직접 건다(기본 Reveal을 끈다) */
  own?: boolean;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const lenis = useLenis();
  const lenisRef = useRef(lenis);
  const reduced = useSyncExternalStore(subscribeReduced, () => matchMedia(REDUCED).matches, () => true);
  const variant = variants.find((v) => v.id === id)!;

  useEffect(() => {
    lenisRef.current = lenis;
    if (!lenis || lerp === undefined) return;
    const before = setLerp(lenis, lerp);
    return () => void setLerp(lenis, before);
  }, [lenis, lerp]);

  // 우측 하단 상자에서 Video 번호를 바꾸면(새로고침 없이) 모션을 다시 걸고 영상 쪽으로 내려간다
  const [fxRun, setFxRun] = useState(0);
  const fxSeen = useRef(0);
  useEffect(() => {
    const on = () => setFxRun((n) => n + 1);
    window.addEventListener(FX_EVENT, on);
    return () => window.removeEventListener(FX_EVENT, on);
  }, []);

  useEffect(() => {
    const root = ref.current;
    const fxChanged = fxRun !== fxSeen.current;
    fxSeen.current = fxRun;
    // 페이지에 들어올 때마다(다른 시안·페이지에서 옮겨 오거나 뒤로 가기로 돌아와도) 맨 위에서 시작한다.
    // 옮겨 갈 때 이 페이지의 모션은 아래 정리 함수가 모두 되돌리고, 들어올 때 처음부터 다시 건다(애니메이션 초기화)
    if (!fxChanged) {
      lenisRef.current?.scrollTo(0, { immediate: true, force: true });
      window.scrollTo(0, 0);
    }
    if (reduced || !root) return;
    const fx = readFx();
    let alive = true;
    const undos: (() => void)[] = [];
    const frames: ((scroll: number, dt: number) => void)[] = [];
    let ctx: gsap.Context | undefined;
    const tick = (_time: number, deltaMs: number) => {
      const scroll = lenisRef.current?.animatedScroll ?? window.scrollY;
      for (const f of frames) f(scroll, deltaMs / 1000);
    };
    // 글꼴이 다 온 뒤(글자 폭·줄바꿈 확정) 건다
    document.fonts.ready.then(() => {
      if (!alive) return;
      ctx = gsap.context(() => {
        const undo = (fn: () => void) => undos.push(fn);
        setup({ root, undo, frame: (fn) => frames.push(fn), fx });
        const reel = root.querySelector<HTMLElement>("[data-spread]");
        if (fx && reel) reelCanvas(reel, fx, undo);
      }, root);
      refreshWhenSettled(root, (fn) => undos.push(fn));
      gsap.ticker.add(tick);
      ScrollTrigger.refresh();
      // 효과를 바꿨으면 영상이 화면에 들어오기 직전 자리로 갔다가 내려가며 효과를 보여 준다
      const reel = root.querySelector<HTMLElement>("[data-spread]");
      if (fxChanged && reel) {
        const top = reel.getBoundingClientRect().top + window.scrollY;
        lenisRef.current?.scrollTo(top - window.innerHeight * 1.1, { immediate: true, force: true });
        window.setTimeout(() => lenisRef.current?.scrollTo(top - window.innerHeight * 0.15, { duration: 1.2 }), 120);
      }
    });
    return () => {
      alive = false;
      gsap.ticker.remove(tick);
      ctx?.revert();
      undos.reverse().forEach((f) => f());
    };
  }, [reduced, setup, fxRun]);

  return (
    <div ref={ref} data-variant={id} data-own-motion={own ? "" : undefined}>
      {children}
      <RefCredit variant={variant} />
    </div>
  );
}
