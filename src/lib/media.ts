/**
 * 미디어 전달 구조 (2026-11-09 결정)
 * - 빨리 떠야 하는 짧은 루프 영상·썸네일 영상 → 자체 서버: AWS S3 + CloudFront CDN
 *   (NEXT_PUBLIC_MEDIA_BASE_URL). 비어 있으면 로컬 public/media 를 쓴다.
 * - 약간 기다려도 되는 본편(소리 있는 긴 영상) → Vimeo 임베드.
 * 콘텐츠 데이터에는 CDN 주소가 아니라 "경로"만 저장해, CDN이 바뀌어도 데이터는 그대로 둔다.
 */

const BASE = (process.env.NEXT_PUBLIC_MEDIA_BASE_URL ?? "").replace(/\/$/, "");

/** 경로(예: "home/showreel-loop.mp4") → 실제 주소 */
export function mediaUrl(path: string) {
  if (/^https?:\/\//.test(path)) return path;
  const clean = path.replace(/^\//, "");
  return BASE ? `${BASE}/${clean}` : `/media/${clean}`;
}

/** 영상 한 편의 데이터 형태 (CMS 스키마와 1:1로 맞춘다) */
export type VideoMedia = {
  /** 포스터 이미지(첫 화면) — 사이트 이미지 또는 CDN 경로 */
  poster: string;
  /** 자동재생 무음 루프(서버) — mp4(H.264) 필수, webm 선택 */
  loop?: { mp4: string; webm?: string };
  /** 본편(Vimeo) — 클릭 시 재생 */
  vimeoId?: string;
  alt: string;
};

export function vimeoEmbedUrl(id: string, opts: { autoplay?: boolean } = {}) {
  const q = new URLSearchParams({
    dnt: "1", // 추적 쿠키 없음
    title: "0",
    byline: "0",
    portrait: "0",
    autoplay: opts.autoplay ? "1" : "0",
  });
  return `https://player.vimeo.com/video/${id}?${q}`;
}
