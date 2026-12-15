/**
 * About(ALT Experience) 콘텐츠 — 추후 CMS(Sanity)로 교체. 피그마 5766:464(데스크톱) / 5766:858(모바일).
 * 카드 스택 9장은 고객 제공 ALT Experience_Interaction 01~06·08~10(07·11 제외, 1600×900 WebP).
 * 그 밖의 사진(히어로 3장, 제작 필름, 이미지 시퀀스 8장)은 피그마에 들어 있는 해상도 낮은 시안 이미지를 그대로 옮긴 임시본 —
 * 고객사 원본을 받으면 같은 이름으로 바꾼다.
 */

export type AboutImage = { src: string; width: number; height: number; alt: string };

const img = (name: string, width: number, height: number, alt: string): AboutImage => ({
  src: `/images/about/${name}.webp`,
  width,
  height,
  alt,
});

/** 줄바꿈이 데스크톱·모바일에서 다른 글(피그마 줄바꿈 그대로) — 블록의 가장 긴 줄 끝 = 오른쪽 콘텐츠선 */
export type AboutLines = { desktop: string[]; mobile: string[] };

/** 맨 위: 헤드라인 2개 사이에 겹쳐 놓인 사진 3장(위 오른쪽 · 가운데 왼쪽 · 아래 오른쪽) */
export const aboutHero = {
  headline: ["Different Minds,", "One Direction."],
  promise: ["Every Step,", "A Better Experience."],
  images: {
    top: img("hero-office", 173, 260, "미디어알트 사무실"),
    middle: img("hero-crew", 720, 305, "촬영 현장의 미디어알트 제작진"),
    bottom: img("hero-lounge", 772, 364, "미디어알트 라운지"),
  },
};

export const aboutProduction = {
  film: img("production", 1046, 571, "모니터에 띄운 브랜드 웹사이트 작업"),
  title: "Starts Before Production.",
  lead: "처음 만나는 순간부터 더 나은 경험은 시작됩니다.",
  ko: {
    desktop: [
      "기획부터 촬영, 편집, 후반 작업까지 하나의 제작 시스템 안에서 움직입니다.",
      "체계화된 프로세스로 어떤 프로젝트든 같은 완성도를 약속합니다.",
    ],
    mobile: [
      "기획부터 촬영, 편집, 후반 작업까지",
      "하나의 제작 시스템 안에서 움직입니다.",
      "체계화된 프로세스로 어떤 프로젝트든",
      "같은 완성도를 약속합니다.",
    ],
  } satisfies AboutLines,
  en: {
    desktop: [
      "From planning and shooting to editing and post-production,",
      "every step runs on one system, delivering the same quality every time.",
    ],
    mobile: [
      "From planning and shooting to editing",
      "and post-production, every step runs on",
      "one system, delivering the same quality",
      "every time.",
    ],
  } satisfies AboutLines,
};

/**
 * 이미지 시퀀스 — 위에서부터 차례로.
 * pairs: 두 장씩 한 줄(여러 줄이면 줄 사이도 같은 간격). tall = 세로로 긴 칸(피그마 Image 01·02), 아니면 16:9
 * stack: 카드 스택(검정 띠, 호버·탭하면 카드가 올라온다)
 * single: 한 장(16:9)
 */
export type AboutBlock =
  | { type: "pairs"; rows: [AboutImage, AboutImage][]; tall?: boolean }
  | { type: "stack"; cards: AboutImage[] }
  | { type: "single"; image: AboutImage };

const card = (n: string, alt: string) => img(`alt-experience-${n}`, 1600, 900, `ALT Experience 제안서 — ${alt}`);

export const aboutSequence: AboutBlock[] = [
  {
    type: "pairs",
    tall: true,
    rows: [[img("gallery-01", 495, 575, "작업 예시 — 인쇄물"), img("gallery-02", 509, 575, "작업 예시 — 모바일 화면")]],
  },
  {
    type: "stack",
    cards: [
      card("01", "표지"),
      card("02", "Concept"),
      card("03", "Key Message"),
      card("04", "Visual Strategy"),
      card("05", "Project Process"),
      card("06", "Visual Moodboard"),
      card("08", "공간 이미지"),
      card("09", "Designing Spaces for Connection"),
      card("10", "Designed for Interaction"),
    ],
  },
  { type: "single", image: img("gallery-03", 1015, 571, "작업 예시 — 패키지") },
  {
    type: "pairs",
    rows: [
      [img("gallery-04", 499, 281, "작업 예시 — 패키지 디테일"), img("gallery-05", 506, 281, "작업 예시 — 키트 패키지")],
      [img("gallery-06", 499, 274, "작업 예시 — 쇼핑백"), img("gallery-07", 506, 274, "작업 예시 — 키캡 그래픽")],
    ],
  },
  { type: "single", image: img("gallery-08", 1015, 568, "작업 예시 — 양장 책자") },
];

export const aboutTeam = {
  title: "Team",
  /** 왼쪽 열(리더십)과 오른쪽 열(제작) */
  columns: [
    ["Creative Director", "Director", "Producer"],
    ["Art Director", "Motion Designer", "AI Designer"],
  ],
};
