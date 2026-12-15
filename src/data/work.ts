import { homeHeroImages } from "@/data/home";
import { workDetails } from "@/data/workDetail";

/**
 * Work(포트폴리오) 데이터 — 추후 CMS(Sanity)로 교체.
 * 지금은 피그마(5766:378 / 5794:450)의 예시 4작품을 반복한 목업이고, 썸네일은 홈 히어로 이미지를 임시로 쓴다(실제 작품 이미지 아님).
 */

/** 위쪽 필터(ALL 제외) — 피그마 순서 */
export const workCategories = ["Brand Film", "Corporate Film", "Motion Graphics", "Commercial", "Interview"] as const;
export type WorkCategory = (typeof workCategories)[number];

export type WorkItem = {
  slug: string;
  title: string;
  summary: string[]; // 줄마다 나눠 적은 소개(피그마 줄바꿈 그대로)
  category: string; // 카드에 보이는 분류 글자(오렌지)
  filter?: WorkCategory; // 필터 분류 — 피그마 예시의 "AI Content"처럼 필터에 없는 분류면 ALL에만 나온다
  thumbnail: string; // 16:9
  href?: string; // 상세 페이지 주소 — 상세가 있는 작품만(지금은 첫 작품 BTGEN)
};

/** 처음에 보이는 개수와 Load More 한 번에 더 보이는 개수 — 4개(큰 카드 1 + 작은 카드 3)가 한 묶음 */
export const WORK_FIRST = 16;
export const WORK_MORE = 8;

const samples: Omit<WorkItem, "slug" | "thumbnail">[] = [
  { title: "BTGEN", summary: ["Biotech Company"], category: "Brand Film", filter: "Brand Film" },
  { title: "Hits", summary: ["AI Platform", "Hyper Screening X"], category: "Motion Graphics", filter: "Motion Graphics" },
  { title: "ALL DAY STAY", summary: ["Cultural Hub"], category: "AI Content" },
  { title: "RIMAN", summary: ["Global Beauty", "& Health Company"], category: "Interview Film", filter: "Interview" },
];

export const workItems: WorkItem[] = Array.from({ length: 24 }, (_, i) => {
  const s = samples[i % samples.length];
  const round = Math.floor(i / samples.length);
  const base = s.title.toLowerCase().replace(/\s+/g, "-");
  const slug = round === 0 ? base : `${base}-${round + 1}`;
  return {
    ...s,
    slug,
    thumbnail: homeHeroImages[i % homeHeroImages.length].src,
    href: workDetails[slug] ? `/work/${slug}` : undefined,
  };
});
