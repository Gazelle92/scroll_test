import { cn } from "@/lib/cn";

/** 다이아몬드(◆) 장식. 기본 크기는 --diamond 토큰(모바일 5 / 데스크톱 8.5) — className에 size-를 주면 그 크기를 쓴다. */
export function Diamond({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 10 10"
      aria-hidden
      className={cn(!/(^|\s)size-/.test(className ?? "") && "size-diamond", "shrink-0 fill-current", className)}
    >
      <path d="M5 0 10 5 5 10 0 5Z" />
    </svg>
  );
}
