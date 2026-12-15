"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { footer, wideRoutes } from "@/data/site";
import { cn } from "@/lib/cn";
import { Diamond } from "@/components/ui/Diamond";
import { SmartLink } from "@/components/ui/SmartLink";
import { FooterLogo } from "./FooterLogo";
import { reveal } from "@/lib/reveal";
import { playReveal, resetReveal } from "@/components/motion/Reveal";
import { coveredFraction } from "./footerCover";

/**
 * 푸터 — 오렌지 배경, 대형 로고. 콘텐츠 시작·끝선은 각 페이지 폭(narrow/wide)에 맞춘다(화면 폭과 무관하게 같은 비율).
 * 본문 뒤 화면 아래에 깔려 있다가(sticky), 스크롤하면 본문이 위로 걷히며 드러난다(이불 걷히듯).
 * 글자는 화면 진입이 아니라 각 덩어리가 절반 넘게 드러날 때 글자마다 올라오고, 다시 덮이면 숨겨져 다음에 또 재생된다.
 */
export function Footer() {
  const pathname = usePathname();
  const wide = wideRoutes.some((r) => pathname.startsWith(r));
  const { contact, companyProfile, social, privacy, copyright } = footer;
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const blocks = Array.from(root.querySelectorAll<HTMLElement>("[data-reveal]"));
    let raf = 0;
    // 절반 넘게 드러나면 재생, 본문에 다시 완전히 덮이면(위로 스크롤) 숨김으로 되돌려 다음에 또 재생
    const check = () => {
      raf = 0;
      blocks.forEach((el) => {
        const shown = coveredFraction(el);
        if (shown >= 0.5) playReveal(el);
        else if (shown === 0) resetReveal(el);
      });
    };
    const onScroll = () => (raf ||= requestAnimationFrame(check));
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    onScroll();
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
    };
  }, [pathname]);

  return (
    <footer ref={ref} data-footer data-cursor-color="white" className="sticky bottom-0 z-0 bg-brand text-black">
      <div className="pt-24 pb-20 lg:pt-40 lg:pb-64">
        <div className={wide ? "container-wide" : "container-narrow"}>
          <div className="flex items-start justify-between gap-20 text-body-m lg:text-body-l">
            <ul {...reveal()} className="flex flex-col gap-4 lg:gap-12">
              <li>
                <SmartLink href={contact.href} className="flex items-center gap-[0.36em] text-white">
                  {contact.label}
                  <Ripple />
                </SmartLink>
              </li>
              <li className="flex items-center gap-4 lg:gap-8">
                <span>{companyProfile.label}</span>
                <span className="flex items-center gap-[0.3em]">
                  <SmartLink href={companyProfile.web.href} className="text-white">
                    {companyProfile.web.label}
                  </SmartLink>
                  <Diamond className="size-[0.41em] text-white" />
                  <SmartLink href={companyProfile.pdf.href} className="text-white">
                    {companyProfile.pdf.label}
                  </SmartLink>
                </span>
              </li>
            </ul>

            <ul {...reveal()} className="flex flex-col gap-4 lg:gap-12">
              {social.map((s) => (
                <li key={s.label}>
                  <SmartLink href={s.href}>{s.label}</SmartLink>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-32 lg:mt-96">
            <FooterLogo />
          </div>

          <div
            {...reveal()}
            className={cn(
              "mt-32 flex flex-col gap-8 text-body-xs",
              "lg:mt-160 lg:flex-row lg:items-start lg:justify-between lg:text-body-s",
            )}
          >
            <SmartLink href={privacy.href}>{privacy.label}</SmartLink>
            <p>{copyright}</p>
          </div>
        </div>
      </div>
    </footer>
  );
}

/**
 * 푸터 마름모 크기·간격(고객 피드백 12/9 예시 이미지): 마름모 = 대문자 높이의 약 56%(글자 크기의 0.41배 — 데스크톱 약 9.4px,
 * 이전 12px), 글자와의 간격 = 대문자 높이의 약 절반(0.3em, Contact는 t 글자 여백이 좁아 0.36em). 글자 크기 기준이라 모바일도 같은 비율로 줄어든다.
 *
 * Contact 옆 다이아몬드(고객 Contact_motion 영상): 가장자리에서 얇은 테두리가 서서히 나와 퍼지며 사라지고,
 * 채운 다이아몬드는 그 사이 살짝 작아졌다 돌아온다. 1.2초마다 반복(globals.css diamond-ripple-*·diamond-beat).
 * 선 굵기는 영상과 같이 다이아몬드 폭의 약 1/17(데스크톱 0.5px).
 */
function Ripple() {
  return (
    <span className="relative flex size-[0.41em]">
      <Diamond className="size-full animate-diamond-beat" />
      <svg viewBox="0 0 10 10" aria-hidden className="absolute inset-0 size-full animate-ripple overflow-visible">
        <path d="M5 0 10 5 5 10 0 5Z" fill="none" stroke="currentColor" strokeWidth="0.5" vectorEffect="non-scaling-stroke" />
      </svg>
    </span>
  );
}
