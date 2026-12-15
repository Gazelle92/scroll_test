import Image from "next/image";
import Link from "next/link";
import { ViewTransition } from "react";
import type { WorkItem } from "@/data/work";
import type { WorkBlock, WorkDetail, WorkMedia, WorkSpace } from "@/data/workDetail";
import { cn } from "@/lib/cn";
import { ClickVideo } from "@/components/media/ClickVideo";
import { LoopVideo } from "@/components/media/LoopVideo";
import { VimeoEmbed } from "@/components/media/VimeoEmbed";

/*
 * Work 상세 — 피그마에 없어 임시 구성. 고객사 요청(12/14)으로 맨 위 제목·소개·정보 없이
 * 이미지(GIF·영상 포함)와 중간 글 블록을 쌓는다(data/workDetail.ts — 한 장 / 여러 장 한 줄 / 글, 블록마다 크기·위치·간격) → View All Work.
 * 글 블록: 소제목은 왼쪽 1단(홈 섹션 라벨처럼), 글은 오른쪽(가장 긴 줄 끝 = 오른쪽 콘텐츠선).
 * 첫 블록은 목록 썸네일에서 커지며 이어지는 화면 전환 자리(View Transitions, 미지원 브라우저는 일반 이동).
 * 폭은 Work 목록과 같은 넓은 컨테이너(1560에서 1440), 크기·위치는 12단 세로선에 맞춘다(2/3·1/2·1/3).
 * 모션: 없음(Work 카드와 같게). 커서: 클릭 영상 위 PLAY, 링크 위 확대.
 */

const space: Record<WorkSpace, string> = { none: "", s: "mt-8 lg:mt-16", m: "mt-40 lg:mt-64", l: "mt-64 lg:mt-120" };
const gap: Record<Exclude<WorkSpace, "l">, string> = { none: "gap-0", s: "gap-8 lg:gap-16", m: "gap-16 lg:gap-32" };
// 모바일은 모두 콘텐츠 폭 그대로, 데스크톱은 12단 중 12·8·6·4단
const size = { full: "", l: "lg:w-2/3", m: "lg:w-1/2", s: "lg:w-1/3" } as const;
const sizes = { full: "(min-width: 1024px) 92vw, 90vw", l: "(min-width: 1024px) 62vw, 90vw", m: "(min-width: 1024px) 46vw, 90vw", s: "(min-width: 1024px) 31vw, 90vw" } as const;
const align = { left: "", center: "lg:mx-auto", right: "lg:ml-auto" } as const;

function Media({ media, sizes: sz }: { media: WorkMedia; sizes: string }) {
  if (media.kind === "image") {
    return (
      <Image
        src={media.src}
        alt={media.alt}
        width={media.width}
        height={media.height}
        sizes={sz}
        unoptimized={media.src.endsWith(".gif")} // GIF는 움직이는 원본 그대로
        className="block h-auto w-full"
      />
    );
  }
  if (media.kind === "loop") return <LoopVideo {...media} />;
  // 누르면 재생되는 영상 — Vimeo ID가 있으면 Vimeo, 없으면 mp4(홈 쇼릴과 같은 방식)
  const v = media.media;
  return (
    <div className="relative overflow-hidden bg-black" style={{ aspectRatio: `${media.width} / ${media.height}` }}>
      {v.vimeoId ? (
        <VimeoEmbed id={v.vimeoId} title={v.alt}>
          {/* eslint-disable-next-line @next/next/no-img-element -- 포스터 한 장 */}
          <img src={v.poster} alt="" className="size-full object-cover" />
        </VimeoEmbed>
      ) : (
        <ClickVideo media={v} />
      )}
    </div>
  );
}

/** 데스크톱은 줄마다 끊고, 모바일은 이어서 흐르는 글(keep이면 모바일도 끊음) */
function Lines({ lines, keep }: { lines: string[]; keep?: boolean }) {
  return lines.map((l, i) => (
    <span key={i} className={keep ? "block" : "lg:block"}>
      {l}
      {i < lines.length - 1 && " "}
    </span>
  ));
}

function Block({ block }: { block: WorkBlock }) {
  if (block.type === "media") {
    const s = block.size ?? "full";
    return (
      <div className={cn(size[s], align[block.align ?? "center"])}>
        <Media media={block.media} sizes={sizes[s]} />
      </div>
    );
  }
  if (block.type === "text") {
    return (
      <div className="flex flex-col gap-16 lg:grid lg:grid-cols-12 lg:gap-0">
        {block.heading && <h2 className="text-body-s lg:col-span-2 lg:cap-top">{block.heading}</h2>}
        <p className="text-body-l lg:col-span-8 lg:col-start-5 lg:justify-self-end lg:cap-top">
          <Lines lines={block.lines} keep={block.keepLines} />
        </p>
      </div>
    );
  }
  const n = block.items.length;
  return (
    <div className={cn("flex", gap[block.gap ?? "s"])}>
      {/* 높이가 같도록 각 장의 비율(가로/세로)만큼 폭을 나눈다 */}
      {block.items.map((m, i) => (
        <div key={i} className="min-w-0" style={{ flex: `${m.width / m.height} 1 0%` }}>
          <Media media={m} sizes={`(min-width: 1024px) ${Math.ceil(92 / n)}vw, ${Math.ceil(90 / n)}vw`} />
        </div>
      ))}
    </div>
  );
}

export function WorkDetailView({ item, detail }: { item: WorkItem; detail: WorkDetail }) {
  return (
    <article className="container-wide pt-20 pb-32 lg:pt-48 lg:pb-120">
      <h1 className="sr-only">{item.title}</h1>
      {detail.blocks.map((b, i) => {
        const block = <Block block={b} />;
        return (
          <div key={i} className={cn(i > 0 && space[b.space ?? "m"])}>
            {i === 0 ? (
              // 목록 썸네일과 같은 이름 — 썸네일이 첫 블록 자리로 커지며 이어진다
              <ViewTransition name={`work-${item.slug}`} share="morph" default="none">
                {block}
              </ViewTransition>
            ) : (
              block
            )}
          </div>
        );
      })}

      <Link href="/work" className="mt-64 inline-block font-display text-display-xs text-brand lg:mt-120">
        View All Work
      </Link>
    </article>
  );
}
