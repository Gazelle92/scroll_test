import type { Metadata } from "next";
import { VBulletproof } from "@/components/variants/VBulletproof";

/** 모션 시안 3 — wearebulletproof.com 모션(검수용, 검색 노출 안 함) */
export const metadata: Metadata = { title: "MediaALT — Motion 3", robots: { index: false, follow: false } };

export default function Page() {
  return <VBulletproof />;
}
