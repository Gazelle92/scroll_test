"use client";

import { useEffect, useRef } from "react";
import { mediaUrl } from "@/lib/media";

/**
 * 소리 없이 자동으로 반복되는 짧은 영상(Work 상세 본문 등).
 * 화면에 보일 때만 재생하고 벗어나면 멈춘다(여러 개가 있어도 가볍게). 동작 줄이기면 재생하지 않고 포스터만 보인다.
 */
export function LoopVideo({ src, poster, width, height, alt }: { src: string; poster: string; width: number; height: number; alt: string }) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const v = ref.current;
    if (!v || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) v.play().catch(() => undefined);
      else v.pause();
    });
    io.observe(v);
    return () => io.disconnect();
  }, []);

  return (
    <video
      ref={ref}
      src={mediaUrl(src)}
      poster={poster}
      width={width}
      height={height}
      muted
      loop
      playsInline
      preload="metadata"
      aria-label={alt}
      className="block h-auto w-full"
    />
  );
}
