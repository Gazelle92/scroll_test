"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import { INTRO_STYLES, readIntroStyle } from "@/components/home/introStyles";
import { FX_EVENT, readFx, REEL_FX, setFx } from "./reelCanvas";
import { variants, type Variant } from "@/data/variants";
import { cn } from "@/lib/cn";

const noop = () => () => {};
const onFx = (cb: () => void) => (window.addEventListener(FX_EVENT, cb), () => window.removeEventListener(FX_EVENT, cb));
/** 지금 주소의 검색어(?intro=·?fx=)에서 key만 바꾼 주소 */
const withParam = (pathname: string, search: string, key: string, value: string | null) => {
  const q = new URLSearchParams(search);
  if (value === null) q.delete(key);
  else q.set(key, value);
  const str = q.toString();
  return str ? `${pathname}?${str}` : pathname;
};

/**
 * 모션 시안 검수용 — 화면 우측 하단의 작은 반투명 상자.
 * 1줄: 섹션 모션 시안 번호(/1 ~ /8, 사이트 안 이동). 2줄: 인트로 스타일 번호(1 ~ 4) — 새로고침으로 이동해 로딩부터 다시 본다(?intro=).
 * 3줄: 쇼릴 캔버스 효과 번호(1 ~ 5, ?fx=) — 새로고침 없이 바꾸고 영상 쪽으로 내려가 보여 준다. 고른 번호를 다시 누르면 끈다.
 * 그 아래: 지금 섹션 모션·인트로가 참고한 사이트 링크(새 창). 평소에는 흐리고 마우스를 올리면 진해진다.
 */
export function RefCredit({ variant }: { variant: Variant }) {
  const pathname = usePathname();
  const fallback = variant.id === "1" ? 1 : 2;
  // 서버·첫 그림은 기본값, 브라우저에서 주소 ?intro=를 읽는다
  const intro = useSyncExternalStore(noop, () => readIntroStyle(fallback), () => fallback);
  const fx = useSyncExternalStore(onFx, readFx, () => 0);
  const search = useSyncExternalStore(onFx, () => window.location.search, () => "");
  const keep = new URLSearchParams(search);
  if (intro === fallback) keep.delete("intro");
  const query = keep.toString() ? `?${keep}` : "";
  const introRef = INTRO_STYLES.find((s) => s.id === intro)?.ref;
  const refs = [...variant.refs, ...(introRef && !variant.refs.some((r) => r.url === introRef.url) ? [introRef] : [])];
  const dot = (on: boolean) =>
    cn("grid size-20 place-items-center rounded-full border border-white/30 tabular-nums", on ? "border-white bg-white text-black" : "hover:border-white");

  return (
    <aside
      aria-label="모션 레퍼런스"
      data-cursor-color="white"
      className="fixed right-12 bottom-12 z-50 flex flex-col gap-8 rounded-[10px] bg-black/55 p-12 text-[11px] leading-[1.45] text-white opacity-60 backdrop-blur-glass transition-opacity duration-300 hover:opacity-100 lg:right-20 lg:bottom-20"
    >
      <nav aria-label="모션 시안" className="flex gap-4">
        {variants.map((v) => (
          <Link key={v.id} href={v.href + query} aria-current={v.id === variant.id ? "page" : undefined} className={dot(v.id === variant.id)}>
            {v.id}
          </Link>
        ))}
      </nav>
      <nav aria-label="인트로 스타일" className="flex items-center gap-4">
        <span className="mr-4 text-white/60">Intro</span>
        {INTRO_STYLES.map((s) => (
          // 인트로는 첫 화면에서만 나오므로 새로고침 이동(<a>)
          <a key={s.id} href={withParam(pathname, search, "intro", String(s.id))} aria-current={s.id === intro ? "true" : undefined} title={s.name} className={dot(s.id === intro)}>
            {s.id}
          </a>
        ))}
      </nav>
      <nav aria-label="쇼릴 효과" className="flex items-center gap-4">
        <span className="mr-4 text-white/60">Video</span>
        {REEL_FX.map((f) => (
          <button key={f.id} type="button" title={f.name} aria-pressed={f.id === fx} onClick={() => setFx(f.id === fx ? 0 : f.id)} className={dot(f.id === fx)}>
            {f.id}
          </button>
        ))}
      </nav>
      <ul className="flex flex-col gap-4">
        {refs.map((r) => (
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
