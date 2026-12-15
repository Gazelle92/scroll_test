"use client";

import Link from "next/link";
import { variants, type Variant } from "@/data/variants";
import { cn } from "@/lib/cn";

/**
 * 모션 시안 검수용 — 화면 우측 하단의 작은 반투명 상자. 다른 시안으로 가는 번호와 이 시안이 참고한 사이트(새 창 링크)만 둔다.
 * 평소에는 흐리고 마우스를 올리면 진해진다.
 */
export function RefCredit({ variant }: { variant: Variant }) {
  return (
    <aside
      aria-label="모션 레퍼런스"
      data-cursor-color="white"
      className="fixed right-12 bottom-12 z-50 flex flex-col gap-8 rounded-[10px] bg-black/55 p-12 text-[11px] leading-[1.45] text-white opacity-60 backdrop-blur-glass transition-opacity duration-300 hover:opacity-100 lg:right-20 lg:bottom-20"
    >
      <nav aria-label="모션 시안" className="flex gap-4">
        {variants.map((v) => (
          <Link
            key={v.id}
            href={v.href}
            aria-current={v.id === variant.id ? "page" : undefined}
            className={cn(
              "grid size-20 place-items-center rounded-full border border-white/30 tabular-nums",
              v.id === variant.id ? "border-white bg-white text-black" : "hover:border-white",
            )}
          >
            {v.id}
          </Link>
        ))}
      </nav>
      <ul className="flex flex-col gap-4">
        {variant.refs.map((r) => (
          <li key={r.url}>
            <a href={r.url} target="_blank" rel="noreferrer" className="underline decoration-white/40 underline-offset-2 hover:decoration-white">
              {r.name} ↗
            </a>
          </li>
        ))}
      </ul>
    </aside>
  );
}
