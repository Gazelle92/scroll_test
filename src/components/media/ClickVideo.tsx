"use client";

import { useRef, useState } from "react";
import { mediaUrl, type VideoMedia } from "@/lib/media";
import { cn } from "@/lib/cn";

/**
 * 클릭해야 재생되는 영상(고객 피드백 11/12: 자동 재생 X)
 * - 처음엔 포스터만 보이고 영상은 받지 않는다. 누르면 소리와 함께 재생, 다시 누르면 멈춘다.
 * - 마우스 커서 옆에 "PLAY / PAUSE" 알약이 따라다닌다(Cursor의 play 상태).
 *   커서가 없는 터치 기기는 가운데에 PLAY 알약을 보여준다.
 */
export function ClickVideo({ media, className }: { media: VideoMedia; className?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);

  const toggle = () => {
    const video = ref.current;
    if (!video) return;
    if (video.paused) video.play().catch(() => undefined);
    else video.pause();
  };

  return (
    <button
      type="button"
      data-cursor="play"
      data-cursor-label={playing ? "PAUSE" : "PLAY"}
      onClick={toggle}
      aria-label={`${media.alt} ${playing ? "일시 정지" : "재생"}`}
      className={cn("absolute inset-0 block size-full", className)}
    >
      <video
        ref={ref}
        className="size-full object-cover"
        poster={media.poster}
        playsInline
        preload="none"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
      >
        {media.loop?.webm && <source src={mediaUrl(media.loop.webm)} type="video/webm" />}
        {media.loop && <source src={mediaUrl(media.loop.mp4)} type="video/mp4" />}
      </video>
      {!playing && (
        <span className="absolute top-1/2 left-1/2 hidden -translate-1/2 rounded-full border border-white-21 bg-white-10 px-16 py-8 text-body-s text-white backdrop-blur-glass [@media(hover:none)]:block">
          PLAY
        </span>
      )}
    </button>
  );
}
