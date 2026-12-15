"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";

/**
 * 다이아몬드 커서 (피그마 5766:1102)
 * - default: 20px 채운 다이아몬드. 기본은 브랜드 오렌지(회색·흰색·검정 바탕 모두 — 사용자 지시 12/14).
 *   이미지·영상·캔버스(히어로) 위에서만 흰색을 difference로 합성해 아래 색의 반대색(대비색)으로 보인다(고객 피드백 11/18).
 *   오렌지 바탕 위(버튼 등, 또는 [data-cursor-color="white"], 예: 푸터)에서는 합성 없이 흰색.
 * - hover  : 링크·버튼 위에서 40px 외곽선으로 확대([data-cursor="hover"]로도 — 예: Work 작품 제목)
 * - view   : [data-cursor="view"] 위 — 40px 외곽선 + "Detail View ↗" 유리 알약
 * - drag   : [data-cursor="drag"] 위(히어로 카드) — 20px 다이아몬드 + "Drag ↔" 유리 알약(옆으로 끌어 넘기기 안내)
 * - play   : [data-cursor="play"] 위(영상) — 20px 다이아몬드 + "PLAY" 유리 알약(data-cursor-label로 바꿈, 예: PAUSE)
 * 터치 기기·마우스 없는 환경에서는 표시하지 않는다.
 */
type CursorState = "default" | "hover" | "view" | "drag" | "play";

const INTERACTIVE = "a, button, [role='button'], label, input, select, textarea, summary";
const BRAND = "rgb(250, 78, 10)"; // --color-orange

/** 커서 아래 바탕에 맞는 커서 색 — 가장 가까운 불투명 바탕을 찾는다.
 *  이미지·영상·캔버스면 반대색 합성(invert), 오렌지 바탕이면 흰색(white), 그 밖은 오렌지(brand) */
function toneAt(el: Element | null): "brand" | "white" | "invert" {
  for (let e = el; e; e = e.parentElement) {
    if (e instanceof HTMLImageElement || e instanceof HTMLVideoElement || e instanceof HTMLCanvasElement) return "invert";
    const bg = getComputedStyle(e).backgroundColor;
    if (bg !== "rgba(0, 0, 0, 0)" && bg !== "transparent") return bg === BRAND ? "white" : "brand";
  }
  return "brand";
}

export function Cursor() {
  const diamondRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLDivElement>(null);
  const [enabled, setEnabled] = useState(false);
  const [visible, setVisible] = useState(false);
  const [state, setState] = useState<CursorState>("default");
  const [white, setWhite] = useState(false);
  const [invert, setInvert] = useState(false);
  const [label, setLabel] = useState("PLAY");

  useEffect(() => {
    const mq = window.matchMedia("(hover: hover) and (pointer: fine)");
    const update = () => setEnabled(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!enabled || !diamondRef.current || !labelRef.current) return;
    const root = document.documentElement;
    root.classList.add("has-custom-cursor");

    const targets = [diamondRef.current, labelRef.current];

    // 일반 커서와 같은 속도: 지연·가속 없이 포인터 위치를 그대로 따라간다.
    // 아래 배경 판단(조상마다 계산된 스타일 읽기)은 커서 아래 요소가 바뀔 때만 한다 — 같은 요소 위에서
    // 움직일 때마다 읽으면 모션이 도는 동안 매번 스타일 재계산을 일으켜 저사양 PC에서 끊겼다
    let lastEl: Element | null = null;
    let lastTone: ReturnType<typeof toneAt> = "brand";
    const onMove = (e: PointerEvent) => {
      const t = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
      targets.forEach((el) => (el.style.transform = t));
      setVisible(true);

      const el = e.target instanceof Element ? e.target : null;
      if (el !== lastEl) {
        lastEl = el;
        lastTone = toneAt(el);
      }
      const tagged = el?.closest<HTMLElement>("[data-cursor]");
      const next: CursorState =
        (tagged?.dataset.cursor as CursorState | undefined) ??
        (el?.closest(INTERACTIVE) ? "hover" : "default");
      setState((prev) => (prev === next ? prev : next));
      if (next === "play") setLabel(tagged?.dataset.cursorLabel ?? "PLAY");
      const onLight = !!el?.closest('[data-cursor-color="white"]') || lastTone === "white";
      setWhite((prev) => (prev === onLight ? prev : onLight));
      const blend = !onLight && lastTone === "invert";
      setInvert((prev) => (prev === blend ? prev : blend));
    };
    const onLeave = () => setVisible(false);
    // 영상을 눌러 재생·정지하면 커서를 움직이지 않아도 알약 글자가 바로 바뀐다(미디어 이벤트는 거품이 없어 캡처로 듣는다)
    const onMedia = (e: Event) => {
      const v = e.target;
      if (v instanceof HTMLVideoElement && v.closest('[data-cursor="play"]')) setLabel(v.paused ? "PLAY" : "PAUSE");
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    // 마우스를 그대로 두고 휠로 스크롤하면 pointermove가 없어, 히어로의 "Drag" 알약이 회색 본문 위에 남았다 —
    // 커서 아래 요소가 바뀔 때 오는 pointerover로도 모양을 다시 정한다
    window.addEventListener("pointerover", onMove, { passive: true });
    document.addEventListener("play", onMedia, true);
    document.addEventListener("pause", onMedia, true);
    document.addEventListener("pointerleave", onLeave);
    return () => {
      root.classList.remove("has-custom-cursor");
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerover", onMove);
      document.removeEventListener("play", onMedia, true);
      document.removeEventListener("pause", onMedia, true);
      document.removeEventListener("pointerleave", onLeave);
    };
  }, [enabled]);

  if (!enabled) return null;

  const large = state === "hover" || state === "view";

  return (
    <>
      <div
        ref={diamondRef}
        aria-hidden
        className={cn(
          "pointer-events-none fixed top-0 left-0 z-50 transition-[opacity,color] duration-300",
          visible ? "opacity-100" : "opacity-0",
          white || invert ? "text-white" : "text-brand",
          invert && "mix-blend-difference",
        )}
      >
        <svg
          viewBox="0 0 40 40"
          className={cn(
            "size-cursor-lg -translate-1/2 overflow-visible transition-transform duration-500 ease-out-expo",
            large ? "scale-100" : "scale-50",
          )}
        >
          <path
            d="M20 0.5 39.5 20 20 39.5 0.5 20Z"
            vectorEffect="non-scaling-stroke"
            className="fill-current stroke-current transition-[fill-opacity,stroke-opacity] duration-300"
            style={{ fillOpacity: large ? 0 : 1, strokeOpacity: large ? 1 : 0 }}
          />
        </svg>
      </div>

      <div
        ref={labelRef}
        aria-hidden
        className="pointer-events-none fixed top-0 left-0 z-50"
      >
        <div
          className={cn(
            "flex -translate-y-1/2 items-center gap-4 rounded-full border border-white-21 bg-white-10 text-body-s text-white backdrop-blur-glass whitespace-nowrap",
            "transition-[opacity,translate] duration-500 ease-out-expo",
            state === "view" && "h-cursor-lg translate-x-32 pr-12 pl-16 opacity-100",
            (state === "drag" || state === "play") && "translate-x-24 px-16 py-4 opacity-100",
            state !== "view" && state !== "drag" && state !== "play" && "translate-x-16 px-16 opacity-0",
          )}
        >
          {state === "view" && (
            <>
              Detail View
              {/* eslint-disable-next-line @next/next/no-img-element -- 24px 아이콘 */}
              <img src="/images/icons/arrow-up-right.svg" alt="" className="size-icon" />
            </>
          )}
          {state === "drag" && (
            <>
              Drag
              {/* 좌우 화살표(↔) — 가로·세로 획 굵기 같은 선 아이콘 */}
              <svg viewBox="0 0 24 24" aria-hidden className="size-icon" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 12h18M7 8l-4 4 4 4M17 8l4 4-4 4" />
              </svg>
            </>
          )}
          {state === "play" && label}
        </div>
      </div>
    </>
  );
}
