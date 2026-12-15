import type { Metadata } from "next";
import { VSantal } from "@/components/variants/VSantal";

/** 모션 시안 5 — santalarch.com 모션(검수용, 검색 노출 안 함) */
export const metadata: Metadata = { title: "MediaALT — Motion 5", robots: { index: false, follow: false } };

export default function Page() {
  return <VSantal />;
}
