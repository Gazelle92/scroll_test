"use client";

import { useLenis } from "lenis/react";
import { useEffect, useRef } from "react";

/**
 * 오버레이 스크롤바 (HUMMMAN 공통 — IDhair·Beyond Captur와 같은 방식)
 * - 기본 스크롤바를 숨겨 스크롤바 유무로 화면 폭이 바뀌지 않게 한다.
 * - 화면 위에 떠 있는 얇은 막대: 스크롤 중·마우스 오버·드래그 때만 0.3초에 걸쳐 나타난다.
 * - 막대 색은 흰색 + difference 블렌드라 검정·회색·오렌지 어느 배경에서도 보인다.
 * - 터치 기기에서는 기본 스크롤바를 그대로 쓴다.
 */
const MIN_THUMB = 40;
const HIDE_DELAY = 600;

export function OverlayScrollbar() {
  const barRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLSpanElement>(null);
  const lenis = useLenis();

  useEffect(() => {
    const bar = barRef.current;
    const thumb = thumbRef.current;
    if (!bar || !thumb) return;

    const root = document.documentElement;
    root.classList.add("has-custom-scrollbar");

    let thumbHeight = 0;
    let scrollLimit = 1;
    let trackSpace = 0;
    let hideTimer = 0;
    let dragging = false;
    let dragOffset = 0;

    const current = () => lenis?.animatedScroll ?? window.scrollY;

    const position = () => {
      thumb.style.transform = `translate3d(0, ${(current() / scrollLimit) * trackSpace}px, 0)`;
    };
    const measure = () => {
      const vh = window.innerHeight;
      const total = root.scrollHeight;
      scrollLimit = Math.max(1, total - vh);
      thumbHeight = Math.max(MIN_THUMB, (vh * vh) / total);
      trackSpace = vh - thumbHeight;
      thumb.style.height = `${thumbHeight}px`;
      bar.classList.toggle("is-disabled", total <= vh + 1);
      position();
    };
    const onScroll = () => {
      position();
      bar.classList.add("is-scrolling");
      window.clearTimeout(hideTimer);
      hideTimer = window.setTimeout(() => bar.classList.remove("is-scrolling"), HIDE_DELAY);
    };
    const scrollToPointer = (clientY: number) => {
      const target = Math.min(1, Math.max(0, (clientY - dragOffset) / trackSpace)) * scrollLimit;
      if (lenis) lenis.scrollTo(target, { immediate: true, force: true });
      else window.scrollTo(0, target);
    };
    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      e.preventDefault();
      dragging = true;
      dragOffset = e.target === thumb ? e.clientY - thumb.getBoundingClientRect().top : thumbHeight / 2;
      root.classList.add("has-scroll-dragging");
      bar.setPointerCapture?.(e.pointerId);
      if (e.target !== thumb) scrollToPointer(e.clientY);
    };
    const onPointerMove = (e: PointerEvent) => dragging && scrollToPointer(e.clientY);
    const onPointerUp = () => {
      dragging = false;
      root.classList.remove("has-scroll-dragging");
    };

    const offLenis = lenis?.on("scroll", onScroll);
    if (!lenis) window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", measure);
    const ro = new ResizeObserver(measure);
    ro.observe(document.body);
    bar.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    measure();

    return () => {
      root.classList.remove("has-custom-scrollbar", "has-scroll-dragging");
      offLenis?.();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", measure);
      ro.disconnect();
      bar.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.clearTimeout(hideTimer);
    };
  }, [lenis]);

  return (
    <div ref={barRef} aria-hidden className="c-scrollbar">
      <span ref={thumbRef} className="c-scrollbar-thumb" />
    </div>
  );
}
