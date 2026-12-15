"use client";

import Image from "next/image";
import { useState, type CSSProperties } from "react";
import type { AboutImage } from "@/data/about";
import { cn } from "@/lib/cn";

/*
 * ALT Experience 카드 스택 — 피그마 5855:248(기본) · 5866:238(호버 샘플) · 5858:239(모바일).
 * 검정 띠 위에 16:9 카드 9장이 같은 간격으로 쌓이고(아래 카드가 위 카드를 덮음), 보이는 부분은 위가 넓고 아래가 좁은 사다리꼴.
 * 기본은 모두 내려와 있고, 마우스를 올린(모바일은 탭한) 카드가 높이의 2/3까지 올라온다 — 위 카드들은 눌리고 아래 카드는 그대로.
 * 배치·모양·움직임은 globals.css [data-alt-*]에서 카드 폭 비율로 계산하고, 여기서는 고른 카드 번호만 넘긴다.
 * 띠는 데스크톱에서 화면 좌우 끝까지, 모바일은 콘텐츠 폭(피그마). 등장 모션 없음.
 */
export function AboutStack({ cards, className }: { cards: AboutImage[]; className?: string }) {
  const [active, setActive] = useState<number | null>(null);
  const state = (i: number) => (active === null || i > active ? "rest" : i === active ? "lifted" : "pressed");

  return (
    <div data-alt-stack className={cn("overflow-hidden bg-black", className)}>
      <ul
        data-alt-stack-stage
        onPointerLeave={(e) => e.pointerType === "mouse" && setActive(null)}
        style={{ "--on": active === null ? 0 : 1, "--k": active ?? 0 } as CSSProperties}
      >
        {cards.map((card, i) => (
          <li key={card.src} data-alt-card={state(i)} style={{ "--i": i, zIndex: i } as CSSProperties}>
            {/* 카드는 링크가 아니라 커서는 글자 없이 커지기만 한다. 터치·펜은 탭으로 올리고, 같은 카드를 다시 탭하면 내린다 */}
            <div
              data-alt-card-face
              data-cursor="hover"
              onPointerEnter={(e) => e.pointerType === "mouse" && setActive(i)}
              onPointerUp={(e) => e.pointerType !== "mouse" && setActive((a) => (a === i ? null : i))}
            >
              <Image src={card.src} alt={card.alt} fill sizes="(min-width: 1024px) 42vw, 64vw" className="object-cover" />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
