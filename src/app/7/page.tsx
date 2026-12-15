import type { Metadata } from "next";
import { VFormat } from "@/components/variants/VFormat";

/** 모션 시안 7 — format.obys.agency 모션(검수용, 검색 노출 안 함) */
export const metadata: Metadata = { title: "MediaALT — Motion 7", robots: { index: false, follow: false } };

export default function Page() {
  return <VFormat />;
}
