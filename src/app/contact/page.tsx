import Image from "next/image";
import { ContactForm } from "@/components/contact/ContactForm";
import { contactInfo, inquiryForm, quoteForm } from "@/data/contact";

export const metadata = { title: "Contact — MediaALT" };

/*
 * Contact — 피그마 5766:268(데스크톱) / 5766:934(모바일), 글자 크기·모션·커서는 홈 기준.
 * 데스크톱: 화면 왼쪽 절반이 흰 판(제작 문의 + 약도 + 주소), 오른쪽 회색에 견적 요청. 두 판은 푸터까지 바로 이어진다.
 *   단 비율은 1560 시안의 콘텐츠 폭 1440 기준 660 · 112 · 668.
 * 모바일: 흰 판 한 단(제작 문의 + 약도 + 주소)만 — 견적 요청 없음, 전화·메일 옆 ↗ 화살표.
 * 글자 등장 모션은 쓰지 않는다(사용자 지시 12/14 — 처음부터 그대로 보임).
 */
export default function Page() {
  const { map, address, links } = contactInfo;
  return (
    // 위 회색 띠(GNB 아래 48)는 여백(margin)이 아니라 안쪽 여백으로 둔다 — margin이면 본문 밖으로 새어 뒤에 깔린 푸터가 비친다
    <section className="relative lg:pt-48">
      <div aria-hidden className="absolute inset-0 bg-white lg:top-48 lg:right-1/2" />
      <div className="relative container-wide grid pt-24 pb-64 lg:grid-cols-[660fr_112fr_668fr] lg:pt-32 lg:pb-120">
        <div>
          <ContactForm form={inquiryForm} />

          {/* 약도는 펼쳐지는 모션 없이 그대로(사용자 지시 12/14) */}
          <div className="mt-64 lg:mt-80">
            <Image src={map.src} width={map.width} height={map.height} alt={map.alt} sizes="(min-width: 1024px) 43vw, 90vw" className="w-full" />
          </div>

          <address className="mt-40 flex flex-col gap-8 text-display-2xs not-italic lg:mt-64">
            {address.map((line) => (
              <span key={line}>{line}</span>
            ))}
          </address>

          <ul className="mt-20 flex flex-col gap-12 text-display-2xs lg:mt-40">
            {links.map(({ label, value, href }) => (
              <li key={label} className="flex flex-col gap-4 lg:flex-row lg:gap-20">
                <span className="text-brand">{label}</span>
                <a href={href} className="flex w-fit items-center gap-[0.43em]">
                  {value}
                  {/* 모바일만 ↗(정사각형, 가로·세로 획 길이 같음, 굵기 1.6) */}
                  <svg aria-hidden viewBox="0 0 12 12" className="size-[0.86em] fill-none stroke-current stroke-[1.6] lg:hidden">
                    <path d="M10 10V2H2M10 2 2 10" />
                  </svg>
                </a>
              </li>
            ))}
          </ul>
        </div>

        <ContactForm form={quoteForm} className="hidden lg:col-start-3 lg:flex" />
      </div>
    </section>
  );
}
