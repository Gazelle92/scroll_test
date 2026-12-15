"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState, ViewTransition } from "react";
import { WORK_FIRST, WORK_MORE, workCategories, type WorkCategory, type WorkItem } from "@/data/work";
import { cn } from "@/lib/cn";
import { reveal } from "@/lib/reveal";
import { Diamond } from "@/components/ui/Diamond";

/*
 * Work 목록 — 피그마 5766:378(데스크톱) / 5794:450(모바일 추가시안 A), 글자 크기·커서는 홈 기준.
 * 4작품이 한 묶음: 큰 카드 1(16:9 이미지 + 정보) + 작은 카드 3.
 *   데스크톱: 3단 격자(1440 → 480씩). 큰 카드는 이미지 2단 + 정보 1단이고 묶음마다 좌우가 바뀐다.
 *            작은 카드는 위 이미지(16:9) + 아래 정보(480×236 비율). 칸 사이는 1px 회색(바탕색) 선, 간격 없음.
 *   모바일: 큰 카드(이미지 위 + 정보 아래), 아래로 작은 카드 3줄(왼쪽 이미지 180 + 오른쪽 정보). 묶음 사이 32.
 * 필터는 바로 걸러 보이고, Load More는 한 번에 2묶음(8작품)씩 더 보인다.
 * 상세 페이지가 있는 작품(item.href — 지금은 첫 작품)만 썸네일·제목이 링크다. 썸네일은 상세 맨 위 영상으로
 * 커지며 이어진다(View Transitions, 상세와 같은 이름 work-<slug>).
 * 모션: 필터만 홈 Services 목록과 같은 글자 등장(Reveal data-reveal — 글자마다 아래에서 올라옴, 사용자 지시 12/14).
 * 그 아래 카드는 등장·호버 모션 없이 그대로 보인다(사용자 지시 12/14). 커서(썸네일 Detail View, 제목 확대)만 바뀐다.
 */

const line = "border-bg"; // 칸 사이 선 색 = 페이지 바탕색(피그마 Gray/BG, Line)

function Thumb({ item, sizes, className }: { item: WorkItem; sizes: string; className?: string }) {
  const cls = cn("relative block aspect-video overflow-hidden bg-muted", className);
  const img = <Image src={item.thumbnail} alt="" fill sizes={sizes} className="object-cover" />;
  // 썸네일 위에서는 커서가 "Detail View ↗" 알약으로 바뀐다(Cursor의 view 상태, 피그마 5766:1102)
  if (!item.href) {
    return (
      <div data-cursor="view" className={cls}>
        {img}
      </div>
    );
  }
  return (
    <ViewTransition name={`work-${item.slug}`} share="morph" default="none">
      <Link href={item.href} prefetch data-cursor="view" aria-label={`${item.title} 상세 보기`} className={cls}>
        {img}
      </Link>
    </ViewTransition>
  );
}

function Info({ item, featured, className }: { item: WorkItem; featured?: boolean; className?: string }) {
  return (
    <div className={cn("flex flex-col justify-between bg-white", className)}>
      <div className="flex flex-col gap-4 lg:gap-8">
        {/* 제목 위에서는 커서가 글자 없이 커지기만 한다(hover 상태). self-start로 글자 너비에만 걸리게 */}
        <h2 data-cursor="hover" className={cn("self-start font-display", featured ? "text-display-xs" : "text-display-2xs lg:text-display-xs")}>{item.href ? <Link href={item.href} prefetch>{item.title}</Link> : item.title}</h2>
        {/* 작은 카드의 소개는 모바일에서 숨긴다(피그마) */}
        <p className={cn("text-body-m lg:text-body-s", !featured && "hidden lg:block")}>
          {item.summary.map((l, i) => (
            <span key={i} className="block">
              {l}
            </span>
          ))}
        </p>
      </div>
      <p className="text-body-s text-brand">{item.category}</p>
    </div>
  );
}

/** 4작품 한 묶음. flip: 큰 카드의 정보가 왼쪽(데스크톱) */
function Group({ items, flip }: { items: WorkItem[]; flip: boolean }) {
  const [main, ...rest] = items;
  return (
    <div className="flex flex-col gap-16 lg:grid lg:grid-cols-3 lg:gap-0">
      <article className="lg:col-span-3 lg:grid lg:grid-cols-3">
        <Thumb
          item={main}
          sizes="(min-width: 1024px) 62vw, 90vw"
          className={cn(`border ${line} lg:col-span-2 lg:border-0 lg:border-r lg:border-b`, flip && "lg:order-2")}
        />
        <Info
          item={main}
          featured
          className={cn(
            `gap-40 border border-t-0 ${line} px-16 pt-12 pb-20 lg:border-0 lg:border-r lg:border-b lg:px-24 lg:pt-24 lg:pb-20`,
            flip && "lg:order-1",
          )}
        />
      </article>
      {/* 작은 카드: 모바일은 한 줄(왼쪽 이미지 + 오른쪽 정보, 줄 사이 8), 데스크톱은 세로(이미지 위 + 정보 아래) */}
      <div className="flex flex-col gap-8 lg:contents">
        {rest.map((item) => (
          <article key={item.slug} className="flex lg:flex-col">
            <Thumb
              item={item}
              sizes="(min-width: 1024px) 31vw, 50vw"
              className={`w-[56.25%] shrink-0 border ${line} lg:w-full lg:border-0 lg:border-r lg:border-b`}
            />
            <Info
              item={item}
              className={`min-w-0 flex-1 border border-l-0 ${line} p-12 lg:aspect-[480/236] lg:flex-none lg:border-0 lg:border-r lg:border-b lg:px-24 lg:pt-24 lg:pb-20`}
            />
          </article>
        ))}
      </div>
    </div>
  );
}

export function WorkList({ items }: { items: WorkItem[] }) {
  const [filter, setFilter] = useState<WorkCategory | "ALL">("ALL");
  const [count, setCount] = useState(WORK_FIRST);

  const list = useMemo(() => (filter === "ALL" ? items : items.filter((it) => it.filter === filter)), [items, filter]);
  const shown = list.slice(0, count);
  const groups = Array.from({ length: Math.ceil(shown.length / 4) }, (_, g) => shown.slice(g * 4, g * 4 + 4));

  return (
    <section className="container-wide pt-20 pb-32 lg:pt-48 lg:pb-120">
      {/* 필터: 데스크톱 한 줄 가운데, 모바일 2단. 마름모는 늘 오렌지, 고른 항목 글자만 오렌지 */}
      <ul {...reveal()} className="grid grid-cols-2 gap-x-16 gap-y-12 text-body-m lg:flex lg:justify-center lg:gap-32 lg:text-display-2xs">
        {(["ALL", ...workCategories] as const).map((c) => (
          <li key={c}>
            <button
              type="button"
              aria-pressed={filter === c}
              onClick={() => {
                setFilter(c);
                setCount(WORK_FIRST);
              }}
              className={cn("flex items-center gap-8", filter === c && "text-brand")}
            >
              <Diamond className="size-[0.45em] text-brand" />
              {c}
            </button>
          </li>
        ))}
      </ul>

      {/* 데스크톱은 모든 묶음이 한 격자처럼 이어지도록 바깥 왼쪽·위 선만 여기서 긋는다 */}
      <div className={`mt-20 flex flex-col gap-32 lg:mt-32 lg:gap-0 lg:border-t lg:border-l ${line}`}>
        {groups.map((g, i) => (
          <Group key={g[0].slug} items={g} flip={i % 2 === 1} />
        ))}
      </div>

      {shown.length < list.length && (
        <button
          type="button"
          onClick={() => setCount((n) => n + WORK_MORE)}
          className="mt-20 font-display text-display-xs text-brand lg:mt-48"
        >
          Load More
        </button>
      )}
    </section>
  );
}
