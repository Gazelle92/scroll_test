"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLenis } from "lenis/react";
import { useEffect, useRef, useState } from "react";
import { nav, wideRoutes } from "@/data/site";
import { variantRoutes } from "@/data/variants";
import { cn } from "@/lib/cn";

/**
 * GNB
 * - Home: 배경 바 없이 히어로 위에 떠 있고, 흰 로고·메뉴에 difference 블렌드를 줘서 아래 배경에 따라 색이 반전된다
 *   (회색 위 검정 계열, 이미지 위 반전). 다만 오렌지 배경(히어로·푸터) 위에서는 반전하면 파랗게 되므로 블렌드 없이 흰색.
 *   스크롤할 때마다 GNB 가운데 높이가 히어로·푸터 위인지 위치 계산으로 확인한다.
 * - 다른 페이지: 기본 배경 바 + 현재 메뉴 오렌지.
 * 아래로 스크롤하면 숨고, 위로 스크롤하면 다시 내려온다.
 * 로고 왼쪽 끝·메뉴 오른쪽 끝은 그 페이지 콘텐츠 시작·끝선(narrow/wide)에 맞춘다(화면 폭과 무관하게 같은 비율).
 */
export function Gnb() {
  const pathname = usePathname();
  // Home(+ 모션 시안 /home-v2, /1 ~ /4): 바 없는 블렌드 GNB
  const dark = pathname === "/" || pathname === "/home-v2" || variantRoutes.includes(pathname);
  const wide = wideRoutes.some((r) => pathname.startsWith(r));
  const [hidden, setHidden] = useState(false);
  const last = useRef(false);
  const [blend, setBlend] = useState(false);
  const lenis = useLenis();
  const checkRef = useRef<(scroll: number) => void>(() => {});

  // GNB 가운데 높이 아래가 히어로이거나, 본문이 그 위로 걷혀 오렌지 푸터가 드러났으면 블렌드 없는 흰 글자.
  // 스크롤마다 화면을 짚어 보지 않고(매 프레임 히트 테스트는 저사양 PC에서 스크롤을 끊음) 히어로 아래 끝·본문 아래 끝의
  // 문서 위치를 크기가 바뀔 때만 재 두고, 스크롤 위치와 비교만 한다. 스크롤 위치는 Lenis가 넘겨주는 값을 쓴다
  // (window.scrollY를 읽으면 그때마다 스타일을 다시 계산한다). 부드러운 스크롤이 꺼진 동작 줄이기 설정이면 기본 스크롤 이벤트로
  useEffect(() => {
    if (!dark) return;
    const header = document.querySelector("header");
    const heroEl = document.querySelector("[data-hero-zone]");
    const mainEl = document.querySelector("main");
    let line = 40, hero = 0, main = Infinity;
    const check = (scroll: number) => {
      const y = scroll + line;
      setBlend(!(y < hero || y >= main));
    };
    checkRef.current = check;
    const measure = () => {
      const sy = window.scrollY;
      line = (header?.offsetHeight ?? 80) / 2;
      hero = heroEl ? heroEl.getBoundingClientRect().bottom + sy : 0;
      main = mainEl ? mainEl.getBoundingClientRect().bottom + sy : Infinity;
      check(sy);
    };
    const onScroll = () => check(window.scrollY);
    const raf = requestAnimationFrame(measure); // 페이지가 그려진 뒤 처음 한 번
    const ro = new ResizeObserver(measure);
    if (mainEl) ro.observe(mainEl);
    window.addEventListener("resize", measure);
    if (!lenis) window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      checkRef.current = () => {};
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", onScroll);
    };
  }, [dark, pathname, lenis]);

  useLenis(({ scroll, direction }) => {
    checkRef.current(scroll);
    const next = direction === 1 && scroll > 120;
    if (direction !== 0 && next !== last.current) {
      last.current = next;
      setHidden(next);
    }
  });

  return (
    <>
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-40 h-gnb transition-transform duration-700 ease-out-expo",
        hidden && "-translate-y-full",
        dark ? cn("text-white", blend && "mix-blend-difference") : "bg-bg text-black",
      )}
    >
      <div className={cn("flex h-full items-center gap-16", wide ? "container-wide" : "container-narrow")}>
        <Link href="/" aria-label="MediaALT 홈" className="shrink-0">
          <span className="logo" />
        </Link>

        <nav aria-label="주 메뉴" className="flex-1">
          <ul className="flex items-center justify-end gap-20 text-body-l whitespace-nowrap lg:gap-64 lg:font-display">
            {nav.map((item) => {
              const active = !dark && pathname.startsWith(item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(active && "text-brand")}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </header>
    {/* Home은 히어로가 화면 맨 위부터 시작하고, 다른 페이지는 GNB 높이만큼 비워 둔다 */}
    {!dark && <div aria-hidden className="h-gnb" />}
    </>
  );
}
