"use client";

import { MotionV2 } from "@/components/home-v2/MotionV2";
import { HomeBody } from "./HomeBody";
import { VariantShell, type VariantSetup } from "./VariantShell";

/**
 * /4 — premotio.com 모션. 12/14에 승인된 /home-v2와 같은 모션(components/home-v2/MotionV2 · motion-v2 엔진)을
 * 시안 번호 체계로 옮겨 레퍼런스 상자와 함께 보여준다. 큰 제목·쇼릴·GNB는 MotionV2가, 본문 글자 등장은 기존 Reveal이 건다.
 */
const none: VariantSetup = () => {};

export function VPremotio() {
  return (
    <VariantShell id="4" setup={none} own={false}>
      <MotionV2>
        <HomeBody />
      </MotionV2>
    </VariantShell>
  );
}
