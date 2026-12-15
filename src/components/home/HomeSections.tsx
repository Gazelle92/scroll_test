import Link from "next/link";
import { Fragment, type CSSProperties, type ReactNode } from "react";
import { homeAbout, homePartners, homeServices, homeShowreel } from "@/data/home";
import { cn } from "@/lib/cn";
import { Diamond } from "@/components/ui/Diamond";
import { ClickVideo } from "@/components/media/ClickVideo";
import { VimeoEmbed } from "@/components/media/VimeoEmbed";
import { reveal } from "@/lib/reveal";

/**
 * 섹션 라벨 — 데스크톱 1단에 고정(옆 제목·목록과 대문자 윗선을 맞춤, cap-top), 모바일은 본문 위.
 * still: 등장 모션 없음(About — 고객 피드백 11/18)
 */
function SectionLabel({ children, className, still }: { children: ReactNode; className?: string; still?: boolean }) {
  return (
    <p {...(still ? {} : reveal())} className={cn("lg:col-start-1 lg:cap-top", className)}>
      {children}
    </p>
  );
}

/* 03 / About — 본문 블록은 우측 콘텐츠선에 붙고(가장 긴 줄 끝 = 우측선) 텍스트는 좌측 정렬.
   라벨은 검정, 헤드라인은 그라데이션(히어로 배경색)으로 칠하고 화면 가운데를 지나면 스크롤 진행도에 맞춰
   검정으로 바뀐다(globals.css [data-ink-*]). 둘 다 등장 모션은 없다 */
export function HomeAbout() {
  const { label, headline, ko, en, link } = homeAbout;
  return (
    <section data-ink-scope className="section-grid flex flex-col lg:grid lg:gap-x-0 gap-20 pt-20 pb-40 lg:gap-y-120 lg:py-64">
      <SectionLabel still className="text-body-m lg:text-body-l">
        {label}
      </SectionLabel>

      <h2 data-ink className="font-display text-display-l lg:col-span-10 lg:col-start-2 lg:cap-top">
        {headline.map((line) => (
          <span key={line} data-ink-paint className="block w-fit">
            {line}
          </span>
        ))}
      </h2>

      {/* 본문 두 문단과 링크는 글자마다 아래에서 올라온다(줄마다 0.2초씩 늦게) */}
      <div {...reveal()} className="flex flex-col gap-20 pt-40 pl-64 text-body-m lg:col-span-10 lg:col-start-2 lg:w-max lg:max-w-full lg:justify-self-end lg:gap-32 lg:pt-0 lg:pl-0">
        {/* 모바일·태블릿은 줄 길이가 화면마다 달라 양쪽 맞춤으로 줄 끝을 우측선에 붙인다(마지막 줄은 왼쪽) */}
        <p className="text-justify break-normal lg:text-left lg:break-keep">
          {ko.map((line, i) => (
            <Fragment key={line}>
              {line}
              {i < ko.length - 1 && <br className="hidden lg:block" />}{" "}
            </Fragment>
          ))}
        </p>
        <p className="text-justify lg:text-left">
          {en.map((line, i) => (
            <Fragment key={line}>
              {line}
              {i < en.length - 1 && <br className="hidden lg:block" />}{" "}
            </Fragment>
          ))}
        </p>
        <Link href={link.href} className="self-start text-brand">
          {link.label}
        </Link>
      </div>
    </section>
  );
}

/* 04 / Showreel — 자동 재생 없이 포스터만, 클릭하면 소리와 함께 재생(Vimeo ID가 생기면 클릭 시 본편) */
export function HomeShowreel() {
  const { label, media } = homeShowreel;
  return (
    <section className="section-grid flex flex-col lg:grid lg:gap-x-0 gap-16 pt-20 pb-40 lg:py-64">
      <SectionLabel className="text-body-s">{label}</SectionLabel>
      <div data-spread className="relative aspect-video w-full overflow-hidden bg-black lg:col-span-10 lg:col-start-2">
        {media.vimeoId ? (
          <VimeoEmbed id={media.vimeoId} title={media.alt}>
            {/* eslint-disable-next-line @next/next/no-img-element -- 포스터 한 장 */}
            <img src={media.poster} alt="" className="size-full object-cover" />
          </VimeoEmbed>
        ) : (
          <ClickVideo media={media} />
        )}
      </div>
    </section>
  );
}

/* 05 / Services */
export function HomeServices() {
  const { label, title, production, creative, link } = homeServices;
  return (
    <section className="section-grid flex flex-col lg:grid lg:gap-x-0 gap-20 pt-20 pb-40 lg:gap-0 lg:py-64">
      <SectionLabel className="text-body-s">{label}</SectionLabel>
      <h2 {...reveal()} className="font-display text-display-m lg:col-span-5 lg:col-start-2 lg:cap-top">
        {title}
      </h2>

      <div className="flex justify-between gap-20 pt-20 text-body-l lg:contents">
        {/* 서비스 목록은 글자마다 올라온다(항목마다 0.15초씩 늦게, 두 목록이 함께 — About 본문과 같은 빠르기로 보이게) */}
        <ul {...reveal()} className="flex flex-col gap-12 lg:col-span-2 lg:col-start-7 lg:[&>li:first-child]:cap-top">
          {production.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
        {/* 오른쪽 목록은 왼쪽 목록 높이까지 늘려, View All Work의 아래 끝(글자 기준선)을 왼쪽 마지막 항목(AI Contents)에 맞춘다(고객 피드백 11/20) */}
        <ul
          {...reveal()}
          className="flex flex-col gap-12 lg:col-span-2 lg:col-start-10 lg:self-stretch lg:justify-self-end lg:[&>li:first-child]:cap-top"
        >
          {creative.map((s) => (
            <li key={s}>{s}</li>
          ))}
          <li className="mt-auto pt-32 lg:pt-40">
            <Link href={link.href} className="text-brand">
              {link.label}
            </Link>
          </li>
        </ul>
      </div>
    </section>
  );
}

/* 06 / Partners — 2줄 무한 가로 흐름. 윗줄은 왼쪽, 아랫줄은 오른쪽으로 흐른다.
 * 같은 목록을 두 번 이어 붙이고 트랙을 -50%까지 옮겨 이음새 없이 반복한다. */
function PartnerList({ names, hidden }: { names: string[]; hidden?: boolean }) {
  return (
    <ul aria-hidden={hidden || undefined} className="flex shrink-0 items-center gap-12 pr-12 lg:gap-32 lg:pr-32">
      {names.map((name) => (
        <Fragment key={name}>
          <li className="shrink-0">{name}</li>
          <li aria-hidden className="flex">
            <Diamond className="text-brand" />
          </li>
        </Fragment>
      ))}
    </ul>
  );
}

export function HomePartners() {
  const { label, rows } = homePartners;
  return (
    <section className="section-grid flex flex-col lg:grid lg:gap-x-0 gap-20 pt-64 pb-64 lg:pt-200 lg:pb-64">
      <SectionLabel className="text-body-s">{label}</SectionLabel>
      {/* 흐르는 줄은 가로 배치(flex)라 글자 자르기(cap-top)가 듣지 않아, 같은 양(본문 L 글자의 0.4배)만큼 끌어올린다 */}
      {/* 흐르는 두 줄도 글자마다 올라온다 — 화면 왼쪽부터 쓸고 지나가고 아랫줄은 0.15초 늦게(Reveal data-reveal-sweep) */}
      <div
        {...reveal()}
        data-reveal-sweep
        className="flex flex-col gap-20 overflow-hidden text-body-l whitespace-nowrap lg:col-span-10 lg:col-start-2 lg:-mt-[0.4em]"
      >
        {rows.map((row, r) => (
          <div key={r}>
            <div
              className={cn("flex w-max animate-marquee", r % 2 === 1 && "[animation-direction:reverse]")}
              style={{ "--marquee-duration": `${row.length * 3}s` } as CSSProperties}
            >
              <PartnerList names={row} />
              <PartnerList names={row} hidden />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
