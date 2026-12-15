"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { HeroIntro } from "./HeroIntro";
import { readIntroStyle, type IntroStyle } from "./introStyles";

/** 셰이더 카드(Three.js)는 브라우저에서만, 첫 화면 HTML과 따로 받는다 */
const HeroTunnel = dynamic(() => import("./HeroTunnel"), { ssr: false });

/**
 * 히어로 — 화면 높이 100%(svh).
 * 배경 글로우는 HeroIntro의 WebGL 셰이더가 그리고(로딩 화면과 같은 캔버스),
 * 스크롤하면 다음 섹션과 함께 위로 올라간다(고정 없음). 좌우로 끌어 카드를 돌릴 수 있다.
 * [data-hero-zone]: 이 범위가 화면 밖이면 배경 셰이더·카드가 그리기를 멈춘다.
 * 첫 화면부터 카드 한 장이 보이고, 첫 등장 뒤 배경 빛이 마우스를 따라 움직인다.
 * 히어로 위에서는 커서 옆에 "Drag ↔" 알약이 따라다닌다(고객 피드백 11/20) — 로딩·펼침이 끝난 뒤부터(HeroIntro).
 * skipIntroOnNav: 사이트 안에서 페이지를 옮겨 오면 로딩 인트로를 건너뛴다(모션 시안).
 * introStyle: 모션 시안의 인트로 스타일 기본값(HeroIntro · introStyles.ts, 주소 ?intro=로 바뀜). Home은 넘기지 않는다(기존).
 * 카드 터널 무대는 시안 비율(데스크톱 1560×800, 모바일 360×340) 그대로 가로 100%로 세로 가운데에 놓는다.
 */
export function Hero({ skipIntroOnNav = false, introStyle }: { skipIntroOnNav?: boolean; introStyle?: IntroStyle } = {}) {
  // 인트로 5(Flutter)는 펼칠 때 양옆으로 10장씩 날리고, 화면 밖 카드는 날아가 사라진다(고객 피드백 12/15 — 배치는 그대로).
  // 주소 ?intro=도 반영 — 카드(HeroTunnel)는 브라우저에서만 그려 서버 HTML과 어긋나지 않는다
  const [spreadTo] = useState(() => ((introStyle ? readIntroStyle(introStyle) : 1) >= 5 ? 10 : 0)); // 5·6
  return (
    <section data-hero data-hero-zone aria-label="MediaALT 작업 이미지" className="relative h-svh touch-pan-y overflow-hidden bg-black select-none">
      <HeroIntro skipOnNav={skipIntroOnNav} introStyle={introStyle} spreadTo={spreadTo}>
        <div className="relative aspect-hero-m lg:aspect-hero">
          <HeroTunnel spreadTo={spreadTo} />
        </div>
      </HeroIntro>
    </section>
  );
}
