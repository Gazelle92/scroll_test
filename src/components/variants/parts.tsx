import { Fragment, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Diamond } from "@/components/ui/Diamond";

/** 모션 시안 공통 조각 — Home(HomeSections)과 같은 글·배치. 등장 모션 표시(data-reveal)는 붙이지 않고 시안이 직접 움직인다 */

export function Label({ children, className, m = "up" }: { children: ReactNode; className?: string; m?: string }) {
  return (
    <p data-m={m} className={cn("text-body-s lg:col-start-1 lg:cap-top", className)}>
      {children}
    </p>
  );
}

/** 데스크톱에서만 배열 단위로 줄바꿈 */
export function Lines({ lines }: { lines: string[] }) {
  return (
    <>
      {lines.map((line, i) => (
        <Fragment key={line}>
          {line}
          {i < lines.length - 1 && <br className="hidden lg:block" />}{" "}
        </Fragment>
      ))}
    </>
  );
}

export function PartnerList({ names, hidden, className }: { names: string[]; hidden?: boolean; className?: string }) {
  return (
    <ul aria-hidden={hidden || undefined} className={cn("flex shrink-0 items-center gap-12 pr-12 lg:gap-32 lg:pr-32", className)}>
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
