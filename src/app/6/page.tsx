import type { Metadata } from "next";
import { VFineActs } from "@/components/variants/VFineActs";

/** 모션 시안 6 — fineacts.co 모션(검수용, 검색 노출 안 함) */
export const metadata: Metadata = { title: "MediaALT — Motion 6", robots: { index: false, follow: false } };

export default function Page() {
  return <VFineActs />;
}
