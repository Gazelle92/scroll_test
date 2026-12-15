import type { Metadata } from "next";
import { VOriginal } from "@/components/variants/VOriginal";

/** 모션 시안 1 — 지금 Home 모션 그대로(비교 기준)(검수용, 검색 노출 안 함) */
export const metadata: Metadata = { title: "MediaALT — Motion 1", robots: { index: false, follow: false } };

export default function Page() {
  return <VOriginal />;
}
