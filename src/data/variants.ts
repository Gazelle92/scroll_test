/**
 * Home 모션 시안(/1 ~ /8) — 고객 피드백 12/15("조금 느리고 딱딱하다, 어워드 사이트처럼 부드럽게, 더 좋은 방향 제안").
 * 화면 배치·글은 Home과 똑같고(HomeSections 그대로) 모션만 다르다. 기본은 "아래에서 올라오는" 등장(사용자 지시 12/15).
 * /1은 지금 Home 모션 그대로(비교 기준). 시안마다 참고한 사이트를 우측 하단 작은 상자(RefCredit)에 링크로 남긴다.
 */

export type VariantRef = { name: string; url: string; note: string };
export type Variant = { id: string; href: string; title: string; summary: string; refs: VariantRef[] };

export const variants: Variant[] = [
  {
    id: "1",
    href: "/1",
    title: "Current",
    summary: "지금 Home 모션 그대로(비교 기준) — 글자마다 2초에 걸쳐 아래에서 올라옴, 영상 상자 평행사변형 펼침",
    refs: [
      {
        name: "3point14.ca",
        url: "https://3point14.ca/",
        note: "지금 글자 등장 모션의 원래 참고(숫자 모션 곡선·시간)",
      },
    ],
  },
  {
    id: "2",
    href: "/2",
    title: "Spyker",
    summary: "마스크 줄·글자 슬라이드 업 · 쇼릴 인셋 → 전체 열림 + 영상 패럴럭스 · 링크 글자 굴리기",
    refs: [
      {
        name: "spykercars.com",
        url: "https://spykercars.com/",
        note: "제목 글자 마스크 슬라이드 업, 풀블리드 ↔ 인셋 영상, 이미지 패럴럭스, 버튼 글자 굴리기",
      },
    ],
  },
  {
    id: "3",
    href: "/3",
    title: "Bulletproof",
    summary: "히어로 위로 덮는 커튼 · 쇼릴 가운데 창 컷 플리커 → 열림 · 서비스 가운데 줄 스포트라이트 · 스크롤 반응 마키",
    refs: [
      {
        name: "wearebulletproof.com",
        url: "https://www.wearebulletproof.com/",
        note: "히어로를 덮고 올라오는 섹션, 인트로 가운데 창 이미지 플리커 → 화면 열림, 가운데 줄만 진해지는 작업 목록, ALWAYS MAKING HEADLINES 마키",
      },
    ],
  },
  {
    id: "4",
    href: "/4",
    title: "Premotio",
    summary: "GNB 글자 굴리기 · 큰 제목 글자 스프링 업 · 쇼릴 스크롤 확대 + 속도 휨",
    refs: [
      {
        name: "premotio.com",
        url: "https://premotio.com/",
        note: "메뉴 글자 굴리기, 아래에서 늘어난 채 튀어 오르는 글자 스프링, 스크롤 빠르기에 따라 휘는 이미지",
      },
    ],
  },
  {
    id: "5",
    href: "/5",
    title: "Santal",
    summary: "줄 마스크 업(줄마다 차분하게) · 쇼릴 천천히 떠오름 · 링크 글자 밀어 올리기",
    refs: [
      {
        name: "santalarch.com",
        url: "https://santalarch.com/",
        note: "줄 단위 마스크(line-mask) 안에서 글이 올라오는 등장, 버튼 글자가 위로 밀려 바뀌는 slide-up 버튼",
      },
    ],
  },
  {
    id: "6",
    href: "/6",
    title: "Fine Acts",
    summary: "단어가 기울어진 채 튀어 오름 · 목록 줄이 하나씩 올라옴 · 쇼릴이 색 패널처럼 아래에서 덮으며 올라옴",
    refs: [
      {
        name: "fineacts.co",
        url: "https://fineacts.co/",
        note: "굵은 글자·단어가 살짝 회전하며 통통 튀어 오르는 등장, 작업 목록 줄이 차례로 올라옴, 다음 섹션이 아래에서 색 패널로 올라와 덮음",
      },
    ],
  },
  {
    id: "7",
    href: "/7",
    title: "Format (Obys)",
    summary: "섹션이 아래에서 올라와 겹쳐 쌓임 · 목록 단어가 슬롯처럼 위로 굴러 멈춤 · 제목 줄 마스크 업",
    refs: [
      {
        name: "format.obys.agency",
        url: "https://format.obys.agency/",
        note: "카드·패널이 아래에서 올라와 앞 것 위로 겹쳐 쌓임, 단어 목록이 위로 굴러가는 세로 티커",
      },
    ],
  },
  {
    id: "8",
    href: "/8",
    title: "Brandon Yasin",
    summary: "이미지가 아래에서부터 열리며 커짐 · 글은 짧게 떠오름 · 목록·파트너 차례로 올라옴",
    refs: [
      {
        name: "brandonyasin.com",
        url: "https://brandonyasin.com/",
        note: "이미지 카드가 아래 변부터 열리며(클립) 차례로 나타나는 갤러리 인트로, 조용한 짧은 글 등장",
      },
    ],
  },
];

export const variantRoutes = variants.map((v) => v.href);
