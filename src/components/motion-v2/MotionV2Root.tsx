"use client";

import type Lenis from "lenis";
import { useLenis } from "lenis/react";
import { useEffect, useRef, useSyncExternalStore, type ReactNode } from "react";
import { startMotion, type V2Setup } from "./engine";
import "./motion-v2.css";

const REDUCED = "(prefers-reduced-motion: reduce)";
const subscribeReduced = (cb: () => void) => {
  const mq = matchMedia(REDUCED);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};

/**
 * v2 모션 시안 페이지 감싸개 — [data-motion-v2="페이지 이름"] 안에서만 모션이 돌고(engine), 페이지 CSS도 이 이름으로 한정한다.
 * setup은 모듈에 둔 함수를 넘긴다(바뀌면 처음부터 다시 만든다). 동작 줄이기 설정이면 아무것도 하지 않는다(처음부터 제자리).
 */
export function MotionV2Root({ name, setup, children }: { name: string; setup: V2Setup; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const lenis = useLenis();
  // 서버·첫 그림에서는 동작 줄이기로 보고 아무것도 하지 않는다
  const reduced = useSyncExternalStore(subscribeReduced, () => matchMedia(REDUCED).matches, () => true);
  const lenisRef = useRef<Lenis | undefined>(undefined);

  useEffect(() => {
    lenisRef.current = lenis;
  }, [lenis]);

  useEffect(() => {
    if (reduced || !ref.current) return;
    return startMotion(ref.current, () => lenisRef.current?.animatedScroll, setup);
  }, [reduced, setup]);

  return (
    <div ref={ref} data-motion-v2={name}>
      {children}
    </div>
  );
}
