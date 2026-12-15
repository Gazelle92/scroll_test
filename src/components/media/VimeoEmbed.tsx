"use client";

import { useState } from "react";
import { vimeoEmbedUrl } from "@/lib/media";

/**
 * Vimeo 본편 — 처음엔 아무것도 받지 않고, 재생을 누르면 그때 플레이어를 불러온다
 * (Vimeo 스크립트가 첫 화면 속도를 늦추지 않게).
 */
export function VimeoEmbed({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  const [active, setActive] = useState(false);
  if (active) {
    return (
      <iframe
        src={vimeoEmbedUrl(id, { autoplay: true })}
        title={title}
        allow="autoplay; fullscreen; picture-in-picture"
        allowFullScreen
        className="absolute inset-0 size-full"
      />
    );
  }
  return (
    <button type="button" data-cursor="play" onClick={() => setActive(true)} className="absolute inset-0 block size-full" aria-label={`${title} 재생`}>
      {children}
    </button>
  );
}
