/** 공통 사이트 데이터 — 추후 CMS(Sanity)로 교체. href가 "#"인 항목은 고객사 확인 필요. */

export type NavItem = { label: string; href: string };

export const nav: NavItem[] = [
  { label: "Work", href: "/work" },
  { label: "Contact", href: "/contact" },
  { label: "ALT Experience", href: "/about" },
];

/** 콘텐츠 폭이 1440(wide)인 페이지. 나머지는 1200(narrow). */
export const wideRoutes = ["/work", "/contact"];

export const footer = {
  contact: { label: "Contact", href: "/contact" },
  companyProfile: {
    label: "Company Profile",
    web: { label: "Web", href: "#" },
    pdf: { label: "PDF", href: "#" },
  },
  social: [
    { label: "YouTube", href: "#" },
    { label: "Instagram", href: "#" },
    { label: "Vimeo", href: "#" },
  ] satisfies NavItem[],
  privacy: { label: "Privacy Policy", href: "#" },
  copyright: "© MediaALT. All rights reserved.",
};
