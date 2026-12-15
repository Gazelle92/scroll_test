import type { Metadata } from "next";
import { VPremotio } from "@/components/variants/VPremotio";
import "../home-v2/motion.css";
/** 모션 시안 4 — premotio.com 모션(= /home-v2)(검수용, 검색 노출 안 함) */
export const metadata: Metadata = { title: "MediaALT — Motion 4", robots: { index: false, follow: false } };

export default function Page() {
  return <VPremotio />;
}
