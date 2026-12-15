"use client";

import { HomeBody } from "./HomeBody";
import { VariantShell, type VariantSetup } from "./VariantShell";

/**
 * /1 — 지금 Home 모션 그대로(비교 기준). 등장 모션은 기존 Reveal이 건다(이 시안은 아무 모션도 더하지 않는다).
 * 다른 시안과 같이 사이트 안 이동 시 로딩 인트로 건너뛰기·맨 위에서 시작·레퍼런스 상자만 붙는다.
 */
const none: VariantSetup = () => {};

export function VOriginal() {
  return (
    <VariantShell id="1" setup={none} own={false}>
      <HomeBody intro={1} />
    </VariantShell>
  );
}
