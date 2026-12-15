"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { homeHeroImages } from "@/data/home";
import { FOOTER_CUT_MS } from "@/lib/imageCut";
import { coveredFraction } from "./footerCover";

/*
 * 푸터 대형 로고 — 피그마 "Footer_logo / Supplied vector" 4조각.
 * 위치는 1200×309 아트보드 기준 비율(%)이라 폭에 따라 그대로 확대·축소된다.
 *
 * 진입 모션(고객 가이드 Logoplay.mp4): 위를 덮은 본문이 (거의) 다 걷히면 작은 ALT 로고 모양에서 가로로 펼쳐진다
 * (고객 피드백 11/20: 반쯤 걷혔을 때 이미 시작해 급하게 끝나던 것 → 12/2: 틈이 있고 너무 느림 → 푸터가 85% 넘게 드러나면 틈 없이 바로 0.8초).
 * - 왼쪽 두 조각은 왼쪽으로, 오른쪽 조각은 오른쪽으로 같은 거리(D = 로고 폭의 17.275%)만큼 벌어지고
 * - 가운데 사진 조각은 왼쪽 막대와 같은 폭에서 양쪽으로 같은 만큼 넓어진다(조각 사이 간격은 내내 같다).
 * - 곡선 cubic-bezier(0.4, 0, 0.05, 1)(영상 프레임을 재서 맞춘 모양) — 시간은 globals.css.
 * 다시 본문에 완전히 덮이면 모아 두어, 드러날 때마다 다시 펼쳐진다. 동작 줄이기 설정이면 펼친 채로 둔다.
 * 접힌 상태에서의 이동량(--from-x)은 조각 자기 폭 기준 %: D ÷ 조각 폭.
 *
 * 사진 조각: 홈 히어로 이미지 15장만(사용자 지시 12/14 — 다른 이미지는 섞지 않고 반복)
 * 무작위 순서로(방문마다 다름) 차례로 바꿔 보여 준다. 첫 로딩 때 받아 둔 캐시를 그대로 쓴다(새로 받지 않음).
 * 로고가 드러나 있는 동안에만 170ms(FOOTER_CUT_MS — 12/9 "살짝 더 빠르게", 이전 210ms)마다 다음 장으로 컷처럼 바로 바뀐다
 * (동작 줄이기면 첫 장 고정).
 */
// 무작위 순서는 브라우저에서 한 번만 정한다(서버 HTML은 빈 목록이라 어긋나지 않는다)
let picked: string[] | undefined;
const pickSlides = () => {
  if (!picked) {
    const pool = homeHeroImages.map((img) => img.src);
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    picked = pool;
  }
  return picked;
};
const noSlides: string[] = [];
const subscribe = () => () => {};
const pieces = [
  { src: "/images/brand/footer-shape-a.svg", inset: "0.65% 65.71% 0.63% 11.89%", fromX: "77.12%" },
  { src: "/images/brand/footer-shape-c.svg", inset: "62.29% 85.01% 0.63% 0%", fromX: "115.24%" },
  { src: "/images/brand/footer-shape-d.svg", inset: "0.65% 0% 0.63% 77.2%", fromX: "-75.77%" },
];

/*
 * 사진 조각(평행사변형): 기울기 = 조각 폭의 20.82%. 펼친 모양과 접힌 모양(왼쪽 막대 폭, 가운데 정렬)은
 * 꼭짓점 수가 같아 CSS가 그 사이를 이어 준다. 접힌 상태는 양쪽이 조각 폭의 30.33%씩 안으로 들어온 모양.
 */
const photoClip = {
  open: "polygon(0% 0%, 79.18% 0%, 100% 100%, 20.82% 100%)",
  closed: "polygon(30.33% 0%, 48.85% 0%, 69.67% 100%, 51.15% 100%)",
};

export function FooterLogo() {
  const ref = useRef<HTMLDivElement>(null);
  const slides = useSyncExternalStore(subscribe, pickSlides, () => noSlides);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let timer = 0;
    let raf = 0;
    const set = (state: "open" | "closed", instant = false) => {
      el.toggleAttribute("data-instant", instant);
      el.dataset.state = state;
    };
    set("closed", true);
    // 푸터는 본문 뒤에 깔려 있어 화면 진입(IntersectionObserver)으로는 알 수 없다 — 드러난 비율을 스크롤마다 잰다.
    // 펼침은 푸터 전체가 85% 넘게 드러났을 때(위를 덮은 본문이 거의 다 걷힘), 접기는 로고가 다시 완전히 덮였을 때
    const footer = el.closest("footer") ?? el;
    const check = () => {
      raf = 0;
      const shown = coveredFraction(el);
      if (coveredFraction(footer) >= 0.85 && el.dataset.state !== "open") set("open");
      else if (shown === 0 && el.dataset.state !== "closed") set("closed", true);
      if (shown > 0 && !timer) timer = window.setInterval(() => setActive((i) => i + 1), FOOTER_CUT_MS);
      if (shown === 0 && timer) {
        window.clearInterval(timer);
        timer = 0;
      }
    };
    const onScroll = () => (raf ||= requestAnimationFrame(check));
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    onScroll();
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
      window.clearInterval(timer);
      delete el.dataset.state;
    };
  }, []);

  return (
    <div ref={ref} data-footer-logo className="relative aspect-footer-logo w-full" role="img" aria-label="MediaALT">
      {pieces.map((p) => (
        <div
          key={p.src}
          data-piece
          className="absolute"
          style={{ inset: p.inset, "--from-x": p.fromX } as CSSProperties}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- 단색 벡터 조각 */}
          <img src={p.src} alt="" className="block size-full" />
        </div>
      ))}
      <div
        data-piece
        className="absolute bg-black"
        style={{ inset: "0.65% 15.89% 0.63% 27.16%", "--clip": photoClip.open, "--from-clip": photoClip.closed } as CSSProperties}
      >
        {/* 지금 장과 다음 장만 둔다 — 15장을 다 두면 한꺼번에 풀어(디코딩) 메모리를 많이 써서 저사양 PC에서 끊겼다.
            다음 장은 투명하게 미리 풀어 두어 바뀌는 순간 바로 보인다 */}
        {slides.length > 0 &&
          [0, 1].map((k) => {
            const src = slides[(active + k) % slides.length];
            return (
              // eslint-disable-next-line @next/next/no-img-element -- 히어로가 받아 둔 원본 캐시를 그대로 쓰려고 변환 없이
              <img
                key={src}
                src={src}
                alt=""
                decoding="async"
                className="absolute inset-0 size-full object-cover"
                style={{ opacity: k === 0 ? 1 : 0 }}
              />
            );
          })}
      </div>
    </div>
  );
}
