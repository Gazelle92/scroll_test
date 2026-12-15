import Image from "next/image";
import { Fragment } from "react";
import { aboutHero, aboutProduction, aboutSequence, aboutTeam, type AboutBlock, type AboutImage, type AboutLines } from "@/data/about";
import { cn } from "@/lib/cn";
import { reveal } from "@/lib/reveal";
import { AboutStack } from "./AboutStack";

/*
 * About(ALT Experience) — 피그마 5766:464(데스크톱 1560) / 5766:858(모바일 360). 글자 크기·커서·세로선 규칙은 홈 기준.
 * 세로선: 데스크톱 섹션 그리드(1440, 12단) 2~11단 = 콘텐츠선 x 180–1380. 왼쪽 정렬 글 블록은 오른쪽 콘텐츠선에 붙이고
 * 내용 폭(w-max)만큼만 차지해 가장 긴 줄 끝 = 오른쪽 선(홈 About 본문과 같은 방식).
 * 모션: 홈과 같은 등장 모션(사용자 지시 12/14) — 글자 덩어리는 글자마다 아래에서 올라오고([data-reveal]),
 * 사진은 가운데 평행사변형에서 좌우로 퍼진다([data-spread]). 카드 스택은 자체 호버와 스택 주변 배경 전환만 있다.
 * 큰 제목 4개의 data-title은 /about-v2(모션 시안, components/about-v2)가 고르는 표시 — /about 화면·동작에는 영향 없음.
 */

/** 사진 한 장(칸을 채움) — 화면에 들어오면 펼쳐진다(홈 Showreel과 같음). className에 absolute가 있으면 그 위치를 쓰고, 없으면 relative */
function Photo({ image, sizes, eager, className }: { image: AboutImage; sizes: string; eager?: boolean; className?: string }) {
  return (
    <div data-spread className={cn(!/(^|\s)absolute(\s|$)/.test(className ?? "") && "relative", "overflow-hidden", className)}>
      <Image src={image.src} alt={image.alt} fill sizes={sizes} loading={eager ? "eager" : undefined} className="object-cover" />
    </div>
  );
}

/** 피그마 줄바꿈 그대로 — 모바일·데스크톱 줄이 달라 둘 다 두고 화면에 맞는 쪽만 보인다 */
function Lines({ lines }: { lines: AboutLines }) {
  const broken = (list: string[]) =>
    list.map((line, i) => (
      <Fragment key={line}>
        {i > 0 && <br />}
        {line}
      </Fragment>
    ));
  return (
    <>
      <span className="lg:hidden">{broken(lines.mobile)}</span>
      <span className="hidden lg:inline">{broken(lines.desktop)}</span>
    </>
  );
}

/* 맨 위 — 헤드라인 두 개 사이에 사진 3장이 겹친다. 사진의 좌우는 12단 세로선(데스크톱 1440 기준 7~9단 · 2~7단 · 5~11단),
   위치·크기는 피그마 비율 그대로 화면 폭에 비례. 쌓임 순서: 위 사진 < 가운데 사진 < 헤드라인 < 아래 사진 < 오렌지 헤드라인.
   GNB 아래 여백은 margin이 아니라 padding — margin이면 본문 밖으로 새어 뒤에 깔린 푸터가 비친다(Contact와 같음) */
export function AboutHero() {
  const { headline, promise, images } = aboutHero;
  return (
    <section className="pt-24 lg:pt-120">
      <div className="section-grid relative aspect-[320/352] lg:aspect-[1440/1292]">
        <h1 {...reveal()} data-title className="absolute top-0 left-0 z-3 font-display text-display-m lg:left-1/12 lg:text-display-l">
          {headline.map((line) => (
            <span key={line} className="block">
              {line}
            </span>
          ))}
        </h1>
        <Photo
          image={images.top}
          eager
          sizes="(min-width: 1024px) 24vw, 27vw"
          className="absolute top-[7.576%] left-1/2 z-1 aspect-[6/5] w-3/10 lg:top-[7.74%] lg:w-1/4"
        />
        <Photo
          image={images.middle}
          eager
          sizes="(min-width: 1024px) 47vw, 54vw"
          className="absolute top-[22.73%] left-0 z-2 aspect-[12/5] w-3/5 lg:top-[23.22%] lg:left-1/12 lg:w-1/2"
        />
        <Photo
          image={images.bottom}
          eager
          sizes="(min-width: 1024px) 54vw, 63vw"
          className="absolute top-[51.14%] left-3/10 z-4 aspect-[28/15] w-7/10 lg:top-[52.63%] lg:left-1/3 lg:aspect-[42/23] lg:w-7/12"
        />
        <p {...reveal()} data-title className="absolute right-0 bottom-0 z-5 text-right font-display text-display-m text-brand lg:right-1/12 lg:text-display-l">
          {promise.map((line) => (
            <span key={line} className="block">
              {line}
            </span>
          ))}
        </p>
      </div>
    </section>
  );
}

/* Starts Before Production — 16:9 필름, 제목·한 줄 소개, 오른쪽 콘텐츠선에 붙은 설명(국·영) */
export function AboutProduction() {
  const { film, title, lead, ko, en } = aboutProduction;
  return (
    <section className="section-grid mt-32 flex flex-col lg:mt-120 lg:grid">
      <Photo image={film} eager sizes="(min-width: 1024px) 77vw, 89vw" className="aspect-video lg:col-span-10 lg:col-start-2" />
      <h2 {...reveal()} data-title className="mt-16 font-display text-display-m lg:col-span-10 lg:col-start-2 lg:mt-40">{title}</h2>
      <p {...reveal()} className="mt-8 text-body-l lg:col-span-10 lg:col-start-2 lg:mt-16 lg:text-body-xl">{lead}</p>
      <div {...reveal()} className="mt-64 flex w-max max-w-full flex-col gap-12 self-end text-body-s lg:col-span-10 lg:col-start-2 lg:mt-40 lg:gap-20 lg:self-start lg:justify-self-end lg:text-body-m">
        <p>
          <Lines lines={ko} />
        </p>
        <p>
          <Lines lines={en} />
        </p>
      </div>
    </section>
  );
}

function SequenceBlock({ block }: { block: AboutBlock }) {
  if (block.type === "stack") return <AboutStack cards={block.cards} className="container-narrow lg:w-full" />;
  if (block.type === "single") {
    return <Photo image={block.image} sizes="(min-width: 1024px) 77vw, 89vw" className="container-narrow aspect-video" />;
  }
  // 두 장씩 같은 폭(가운데 간격의 한가운데 = 데스크톱 7단 시작선). 칸 비율은 피그마 그대로(세로 칸 · 16:9 칸)
  return (
    <div className="container-narrow grid grid-cols-2 gap-16 lg:gap-80">
      {block.rows.flat().map((image) => (
        <Photo
          key={image.src}
          image={image}
          sizes="(min-width: 1024px) 36vw, 43vw"
          className={block.tall ? "aspect-[152/176] lg:aspect-[560/671]" : "aspect-video lg:aspect-[560/326]"}
        />
      ))}
    </div>
  );
}

/* 이미지 시퀀스 — 사이 간격 모바일 20 · 데스크톱 80. 뒤에 깔린 검정 판(data-alt-dark)은 카드 스택이 화면에 들어오면
   나타나 페이지 배경이 회색 → 검정으로 바뀌어 보이고, 스택이 빠져나가면 다시 사라진다(globals.css, 고객 코멘트).
   판은 이 시퀀스(사진만 있는 구간)에만 깔려 위아래 글자가 검정 위에 놓이지 않는다 */
export function AboutSequence() {
  return (
    <div data-alt-zone className="relative isolate mt-32 flex flex-col gap-20 lg:mt-80 lg:gap-80">
      <div aria-hidden data-alt-dark className="absolute inset-x-0 -inset-y-16 -z-1 bg-black lg:-inset-y-40" />
      {aboutSequence.map((block, i) => (
        <SequenceBlock key={i} block={block} />
      ))}
    </div>
  );
}

/* Team — 제목(2단~) · 리더십(6단~) · 제작(오른쪽 콘텐츠선에 붙임, 가장 긴 줄 끝 = 오른쪽 선). 데스크톱은 대문자 윗선 맞춤(홈 Services와 같게) */
export function AboutTeam() {
  const { title, columns } = aboutTeam;
  const [lead, crew] = columns;
  return (
    <section className="section-grid mt-32 flex flex-col gap-20 pb-40 lg:mt-80 lg:grid lg:gap-0 lg:pb-96">
      <h2 {...reveal()} data-title className="font-display text-display-s lg:col-span-4 lg:col-start-2 lg:cap-top">{title}</h2>
      <div className="flex justify-between gap-16 text-body-l lg:contents">
        <ul {...reveal()} className="flex flex-col gap-20 lg:col-span-3 lg:col-start-6 lg:gap-32 lg:[&>li:first-child]:cap-top">
          {lead.map((role) => (
            <li key={role}>{role}</li>
          ))}
        </ul>
        <ul {...reveal()} className="flex w-max flex-col gap-20 lg:col-span-3 lg:col-start-9 lg:justify-self-end lg:gap-32 lg:[&>li:first-child]:cap-top">
          {crew.map((role) => (
            <li key={role}>{role}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}
