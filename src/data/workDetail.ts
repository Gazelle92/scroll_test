import type { VideoMedia } from "@/lib/media";

/**
 * Work 상세 페이지 데이터 — 추후 CMS(Sanity)의 "본문 블록" 스키마로 그대로 옮긴다.
 * 고객사 요청(12/14): 맨 위 제목·소개·정보 없이 이미지(GIF·영상 포함)를 자유롭게 배치하고, 중간중간 글을 넣는다.
 * 참고(사용자 제공 Behance 예시 3건)의 공통점을 블록으로 나눴다:
 *  - media: 한 장(이미지·GIF·영상)을 크기(full / l 2/3 / m 1/2 / s 1/3)와 위치(왼쪽·가운데·오른쪽)를 골라 올린다
 *  - row  : 여러 장을 한 줄에 붙여 올린다(높이가 같게 각자 비율대로 폭을 나눔, 사이 간격 선택)
 *  - text : 이미지 사이에 넣는 글(소제목 선택)
 *  - space: 블록 위 간격(none = 앞 블록에 딱 붙임)
 * 첫 블록이 목록 썸네일에서 이어지는 화면 전환 자리다(보통 본편 영상).
 * 지금은 첫 작품(BTGEN)만 있고, 글·이미지는 모두 임시(16:9는 ALT Experience 시안, 세로·정사각은 홈 히어로 이미지를 잘라 씀, GIF는 쇼릴에서 뽑음).
 */

/** 본문에 올리는 한 장 */
export type WorkMedia =
  /** 이미지 — .gif 는 움직이는 그대로 보인다 */
  | { kind: "image"; src: string; width: number; height: number; alt: string }
  /** 소리 없이 자동으로 반복되는 짧은 영상(mp4 경로 — lib/media mediaUrl) */
  | { kind: "loop"; src: string; poster: string; width: number; height: number; alt: string }
  /** 누르면 소리와 함께 재생되는 영상(Vimeo ID가 있으면 Vimeo, 없으면 mp4) */
  | { kind: "video"; media: VideoMedia; width: number; height: number };

export type WorkSpace = "none" | "s" | "m" | "l";

export type WorkBlock =
  | { type: "media"; media: WorkMedia; size?: "full" | "l" | "m" | "s"; align?: "left" | "center" | "right"; space?: WorkSpace }
  | { type: "row"; items: WorkMedia[]; gap?: Exclude<WorkSpace, "l">; space?: WorkSpace }
  /** lines: 데스크톱에서는 한 줄씩 끊고(가장 긴 줄 끝 = 오른쪽 콘텐츠선), 모바일에서는 이어서 흐른다.
   *  keepLines: 모바일에서도 줄마다 끊는다(크레딧 목록 등) */
  | { type: "text"; heading?: string; lines: string[]; keepLines?: boolean; space?: WorkSpace };

export type WorkDetail = {
  blocks: WorkBlock[];
};

const img = (name: string, width: number, height: number, alt: string): WorkMedia => ({
  kind: "image",
  src: `/images/work/btgen/${name}`,
  width,
  height,
  alt,
});

/** 상세가 있는 작품(slug → 상세) */
export const workDetails: Record<string, WorkDetail> = {
  btgen: {
    blocks: [
      {
        type: "media",
        media: {
          kind: "video",
          width: 1920,
          height: 1080,
          media: {
            poster: "/images/home/hero/home-interaction-01.webp",
            loop: { mp4: "home/showreel-loop.mp4" },
            vimeoId: undefined,
            alt: "BTGEN 브랜드 필름",
          },
        },
      },
      { type: "media", media: img("wide-1.webp", 1600, 900, "BTGEN 키 비주얼") },
      {
        type: "row",
        gap: "none",
        space: "none",
        items: [img("portrait-1.webp", 720, 900, "BTGEN 장면 1"), img("portrait-2.webp", 720, 900, "BTGEN 장면 2")],
      },
      {
        type: "text",
        heading: "Concept",
        space: "l",
        lines: [
          "보이지 않는 연구의 시간을 빛과 입자로 시각화했습니다.",
          "작은 세포에서 시작된 움직임이 하나의 흐름이 되어",
          "브랜드의 메시지로 확장되는 과정을 표현했습니다.",
        ],
      },
      { type: "media", size: "l", align: "right", space: "l", media: img("wide-2.webp", 1600, 900, "BTGEN 장면 3") },
      {
        type: "media",
        size: "m",
        align: "left",
        media: { kind: "image", src: "/images/work/btgen/motion.gif", width: 720, height: 405, alt: "BTGEN 입자 모션" },
      },
      {
        type: "media",
        space: "l",
        media: {
          kind: "loop",
          src: "home/showreel-loop.mp4",
          poster: "/images/home/showreel-poster.png",
          width: 1920,
          height: 1080,
          alt: "BTGEN 모션 루프",
        },
      },
      {
        type: "row",
        gap: "s",
        items: [img("square-1.webp", 800, 800, "BTGEN 디테일 1"), img("square-2.webp", 800, 800, "BTGEN 디테일 2"), img("square-3.webp", 800, 800, "BTGEN 디테일 3")],
      },
      { type: "media", size: "m", align: "center", media: img("wide-3.webp", 1200, 675, "BTGEN 장면 4") },
      { type: "media", media: img("wide-4.webp", 1600, 900, "BTGEN 장면 5") },
      {
        type: "text",
        heading: "Credits",
        space: "l",
        keepLines: true,
        lines: ["Client — BTGEN", "Production — MediaALT", "Director · Motion · Edit — MediaALT"],
      },
    ],
  },
};
