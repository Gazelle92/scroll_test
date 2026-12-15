"use client";

import { ReactLenis } from "lenis/react";
import { useEffect, useState, type ReactNode } from "react";
import "@/lib/appState"; // 처음 들어온 주소를 첫 화면에서 기록해 둔다(lib/appState)

/**
 * 사이트 전체 부드러운 스크롤.
 * Lenis가 자체 RAF(autoRaf)로 돈다(스크롤 연동 모션은 CSS scroll-driven·IntersectionObserver를 써서 ScrollTrigger는 두지 않는다).
 * 동작 줄이기 설정이면 Lenis 없이 브라우저 기본 스크롤을 쓴다.
 * (11/26에 넣은 검수용 "Lenis 스크롤 삭제" 스위치는 12/14 사용자 지시로 없앴다 — 모두 Lenis 부드러운 스크롤)
 */
export function SmoothScroll({ children }: { children: ReactNode }) {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener("change", update);
    // 스위치를 켰던 방문자의 브라우저에 남은 저장값을 지운다
    try {
      localStorage.removeItem("mediaalt-lenis-off");
    } catch {}
    return () => mq.removeEventListener("change", update);
  }, []);

  if (reduced) return <>{children}</>;

  return (
    <ReactLenis root options={{ autoRaf: true, lerp: 0.1 }}>
      {children}
    </ReactLenis>
  );
}
