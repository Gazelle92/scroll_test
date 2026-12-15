/** Home 콘텐츠 — 추후 CMS(Sanity)로 교체 */

import type { VideoMedia } from "@/lib/media";

export const homeAbout = {
  label: "About",
  headline: ["Beyond Results,", "into Experience."],
  /** 데스크톱에서는 배열 단위로 줄바꿈, 모바일에서는 자연스럽게 흐른다 */
  ko: [
    "미디어알트는 기업과 기관의 메시지를 명확한 시각 콘텐츠로 구현합니다.",
    "체계적인 시스템과 차별화된 방식으로, 제작의 모든 과정에서 더 나은 경험을 제공합니다.",
  ],
  en: [
    "MediaALT turns messages from organizations into clear visual content.",
    "With a systematic process and distinctive approach, we deliver a better",
    "experience at every stage.",
  ],
  link: { label: "ALT Experience", href: "/about" },
};

export const homeShowreel: { label: string; media: VideoMedia } = {
  label: "Showreel",
  media: {
    poster: "/images/home/showreel-poster.png",
    /** 클릭 시 재생하는 영상(소리 있음) — 서버(S3·CloudFront) 경로. Vimeo ID가 생기면 그쪽이 우선 */
    loop: { mp4: "home/showreel-loop.mp4" },
    /** 본편 Vimeo ID — 고객사 전달 후 입력하면 클릭 시 재생된다 */
    vimeoId: undefined,
    alt: "MediaALT Showreel",
  },
};

export const homeServices = {
  label: "Services",
  title: "Specialize in",
  production: ["Brand Film", "Corporate Film", "Motion Graphics", "Commercial", "Interview", "AI Contents"],
  creative: ["Branding", "Design", "Goods", "Media art"],
  link: { label: "View All Work", href: "/work" },
};

export const homePartners = {
  label: "Partners",
  rows: [
    ["LG", "SAMSUNG", "HANWHA", "HYUNDAI", "SK", "GOOGLE", "NAVER CLOUD", "LOTTE", "CJ ENM", "KIA", "DAESANG", "GAON GROUP", "AITRICS", "MAKINAROCKS"],
    ["SEOUL", "BANK OF KOREA", "KEPCO", "KOREA TOURISM", "NHIS", "KODIT", "KPBMA", "KMI", "SEOUL NATIONAL UNIV.", "KERIS", "ULSAN PORT"],
  ],
};

/** 히어로 터널 카드 이미지(16:9, 1600×900 WebP) — 15장 풀에서 화면 안 중복 없이 순환한다 */
export type HeroImage = { src: string };
export const homeHeroImages: HeroImage[] = Array.from({ length: 15 }, (_, i) => ({
  src: `/images/home/hero/home-interaction-${String(i + 1).padStart(2, "0")}.webp`,
}));
