/**
 * Contact 페이지 데이터 — 추후 CMS(Sanity)로 교체.
 * 피그마(5766:268 / 5766:934)에 선택지가 있는 건 장르뿐이라, 나머지 선택지는 임시안이다(고객사 확인 필요).
 */

export type FieldType = "text" | "tel" | "email" | "url" | "select" | "date" | "textarea";

export type ContactField = {
  name: string;
  label: string; // 한글 라벨
  en: string; // 오른쪽 작은 영문 라벨
  type: FieldType;
  placeholder?: string;
  options?: string[];
  required?: boolean;
  wide?: boolean; // 데스크톱에서 두 칸을 다 쓰는 칸(문의 내용)
};

export type ContactForm = {
  id: string;
  title: string;
  en: string;
  fields: ContactField[];
};

const person: ContactField[] = [
  { name: "company", label: "기업 / 기관명", en: "Company / Organization", type: "text" },
  { name: "name", label: "성함 / 직책", en: "Name / Title", type: "text", required: true },
  { name: "phone", label: "연락처", en: "Phone", type: "tel", required: true },
  { name: "email", label: "이메일", en: "Email", type: "email", required: true },
];

const pick = "선택해 주세요";

/** 왼쪽(모바일은 이것만): 제작 문의 */
export const inquiryForm: ContactForm = {
  id: "inquiry",
  title: "제작 문의",
  en: "Project Inquiry",
  fields: [
    ...person,
    {
      name: "details",
      label: "문의 내용",
      en: "Project Details",
      type: "textarea",
      wide: true,
      placeholder: [
        "아직 정해지지 않아도 괜찮습니다.",
        "아이디어나 필요한 내용을 알려주세요.",
        "프로젝트에 맞는 제작 방향과 다음 단계를 제안해드립니다.",
      ].join("\n"),
    },
  ],
};

/** 오른쪽(데스크톱만): 견적 요청 */
export const quoteForm: ContactForm = {
  id: "quote",
  title: "견적 요청",
  en: "Request a Quote",
  fields: [
    ...person,
    {
      name: "genre",
      label: "장르",
      en: "Genre",
      type: "select",
      placeholder: pick,
      options: ["Brand Film", "Corporate Film", "Motion Graphics", "Commercial", "Interview", "AI Contents", "Branding"],
    },
    // 아래 선택지는 임시안(피그마에 없음)
    { name: "production", label: "제작 방식", en: "Production Type", type: "select", placeholder: pick, options: ["실사 촬영", "모션그래픽", "3D", "AI", "혼합", "미정"] },
    { name: "quantity", label: "제작 편수", en: "Quantity", type: "select", placeholder: pick, options: ["1편", "2–3편", "4–5편", "6편 이상", "미정"] },
    { name: "language", label: "언어", en: "Language", type: "select", placeholder: pick, options: ["한국어", "영어", "한국어 + 영어", "기타 언어", "미정"] },
    { name: "voiceover", label: "성우 녹음", en: "Voice-over", type: "select", placeholder: pick, options: ["필요", "불필요", "미정"] },
    {
      name: "budget",
      label: "예산 범위",
      en: "Budget Range",
      type: "select",
      placeholder: pick,
      options: ["1천만 원 미만", "1천만–3천만 원", "3천만–5천만 원", "5천만–1억 원", "1억 원 이상", "미정"],
    },
    { name: "delivery", label: "희망 납품일", en: "Delivery Date", type: "date", placeholder: "날짜를 선택해 주세요" },
    { name: "reference", label: "레퍼런스 링크", en: "Reference Link", type: "url", placeholder: "https://" },
    {
      name: "details",
      label: "프로젝트 설명 / 추가 요청 사항",
      en: "Project Details / Additional Requests",
      type: "textarea",
      wide: true,
      placeholder: [
        "구체적인 조건이 있다면 더 명확한 답변을 드릴 수 있습니다.",
        "프로젝트 정보를 남겨주시면",
        "범위와 조건을 검토해 예상 견적과 진행 방향을 안내해드립니다.",
      ].join("\n"),
    },
  ],
};

export const consentLabel = "개인정보처리 방침 동의";

export const contactInfo = {
  map: { src: "/images/contact/map.webp", width: 1600, height: 928, alt: "미디어알트 오시는 길 약도 — 신사역과 논현역 사이, 신반포로47길" },
  address: ["서울시 서초구 신반포로47길 52, 3층", "3F, 52, Sinbanpo-ro 47-gil, Seocho-gu, Seoul"],
  links: [
    { label: "tel", value: "02. 6925. 3314", href: "tel:0269253314" },
    { label: "mail", value: "hello@mediaalt.kr", href: "mailto:hello@mediaalt.kr" },
  ],
};
