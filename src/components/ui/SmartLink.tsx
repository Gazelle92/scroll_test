import Link from "next/link";
import type { ComponentProps } from "react";
import { isExternal } from "@/lib/cn";

type Props = Omit<ComponentProps<"a">, "href"> & { href: string };

/** 내부 경로는 next/link, 외부·tel·mailto는 일반 a 태그로 연결. */
export function SmartLink({ href, children, ...rest }: Props) {
  if (isExternal(href)) {
    const blank = href.startsWith("http");
    return (
      <a href={href} {...(blank ? { target: "_blank", rel: "noreferrer" } : {})} {...rest}>
        {children}
      </a>
    );
  }
  return (
    <Link href={href} {...rest}>
      {children}
    </Link>
  );
}
