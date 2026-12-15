import type { Metadata } from "next";
import { VBrandon } from "@/components/variants/VBrandon";

/** 모션 시안 8 — brandonyasin.com 모션(검수용, 검색 노출 안 함) */
export const metadata: Metadata = { title: "MediaALT — Motion 8", robots: { index: false, follow: false } };

export default function Page() {
  return <VBrandon />;
}
