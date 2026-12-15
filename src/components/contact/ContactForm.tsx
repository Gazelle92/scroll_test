"use client";

import { useLenis } from "lenis/react";
import { useState, type FormEvent, type KeyboardEvent, type PointerEvent } from "react";
import { consentLabel, type ContactField, type ContactForm as Form } from "@/data/contact";
import { cn } from "@/lib/cn";
import { Diamond } from "@/components/ui/Diamond";

/*
 * 문의 폼 — 이번 단계는 화면과 입력 검사만(전송은 다음 단계: Vercel 서버 함수 + 메일 발송).
 * 글자 크기는 홈 토큰: 라벨·입력 본문 M(모바일 12)·S(데스크톱 16), 영문 라벨 XS, 제목 display-2xs(홈 본문 20 · 모바일 14).
 * 칸 높이·안쪽 여백은 글자 크기 기준(em)이라 화면 폭에 따라 글자와 함께 커진다(데스크톱 1560에서 48px).
 * 누른 칸만 테두리가 바로 오렌지(피그마 프로토타입). 선택 칸은 목록이 열려 있는 동안에도 오렌지(globals.css .field-select:open).
 */

const box =
  "block w-full border border-black bg-transparent px-[1em] text-black outline-none placeholder:text-muted focus:border-brand data-[invalid]:border-brand";

/** 선택 칸 오른쪽 오렌지 삼각형(피그마 14×13) */
/** 선택 칸 오른쪽 오렌지 삼각형(피그마 14×13). 선택 칸은 지원 브라우저에서 이 대신 칸 안의 아이콘이 열릴 때 돌아간다(globals.css) */
function Triangle() {
  return (
    <svg aria-hidden viewBox="0 0 14 13" className="pointer-events-none absolute top-1/2 right-[1em] w-[0.875em] -translate-y-1/2 fill-brand">
      <path d="M7 12.12 0 0h14L7 12.12Z" />
    </svg>
  );
}

function Control({ field, id, invalid }: { field: ContactField; id: string; invalid: boolean }) {
  const common = {
    id,
    name: field.name,
    required: field.required,
    "aria-invalid": invalid || undefined,
    "data-invalid": invalid ? "" : undefined,
  };
  const [empty, setEmpty] = useState(true);
  const lenis = useLenis();

  // 목록이 칸 아래로만 열리므로, 화면 아래 공간이 목록 높이보다 모자라면 여는 순간 그만큼 페이지를 내린다
  const openBelow = (select: HTMLSelectElement) => {
    const fs = parseFloat(getComputedStyle(select).fontSize);
    const list = ((select.options.length - 1) * 2.35 + 1.25) * fs + 24; // 줄 높이(위아래 0.375em + 줄 간격 1.6em) × 항목 수 + 목록 위아래 여백 + 여유
    const lack = select.getBoundingClientRect().bottom + list - window.innerHeight;
    if (lack <= 0) return;
    const to = window.scrollY + lack;
    // 페이지도 툭 내려가지 않고 목록이 펼쳐지는 동안 같이 부드럽게 내려간다(목록은 칸에 붙어 따라온다)
    if (lenis) lenis.scrollTo(to, { duration: 0.7, force: true });
    else window.scrollTo(0, to);
  };
  const onPointerDown = (e: PointerEvent<HTMLSelectElement>) => openBelow(e.currentTarget);
  const onKeyDown = (e: KeyboardEvent<HTMLSelectElement>) => {
    if ([" ", "Enter", "ArrowDown", "ArrowUp"].includes(e.key)) openBelow(e.currentTarget);
  };

  if (field.type === "textarea")
    return (
      <textarea
        {...common}
        placeholder={field.placeholder}
        className={cn(box, "block h-[7em] resize-none py-[1em] lg:h-[18.75em] lg:p-[1.25em]")}
      />
    );

  if (field.type === "select")
    return (
      <div className="relative">
        {/* 지원 브라우저(크롬 135+)는 펼친 목록도 피그마처럼(오렌지 테두리·고른 줄 오렌지) — globals.css .field-select */}
        <select
          {...common}
          defaultValue=""
          onPointerDown={onPointerDown}
          onKeyDown={onKeyDown}
          className={cn(box, "field-select h-[3em] appearance-none pr-[2.5em]")}
        >
          <option value="" disabled hidden>
            {field.placeholder}
          </option>
          {field.options?.map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
        <Triangle />
      </div>
    );

  if (field.type === "date")
    return (
      // 날짜 칸은 피그마에서 선택 칸 모양 — 비어 있으면 안내 문구를 보이고, 누르면 달력을 연다
      <div className="relative">
        <input
          {...common}
          type="date"
          onChange={(e) => setEmpty(!e.currentTarget.value)}
          onClick={(e) => e.currentTarget.showPicker?.()}
          className={cn(
            box,
            "peer h-[3em] pr-[2.5em] [&::-webkit-calendar-picker-indicator]:hidden",
            empty && "text-transparent focus:text-black",
          )}
        />
        {empty && (
          <span aria-hidden className="pointer-events-none absolute inset-y-0 left-[1em] flex items-center text-muted peer-focus:hidden">
            {field.placeholder}
          </span>
        )}
        <Triangle />
      </div>
    );

  return <input {...common} type={field.type} placeholder={field.placeholder} className={cn(box, "h-[3em]")} />;
}

function errorText(el: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement) {
  if (el.validity.valueMissing) return el.type === "checkbox" ? "개인정보처리 방침에 동의해 주세요." : "필수 입력 항목입니다.";
  if (el.validity.typeMismatch) return el.type === "email" ? "이메일 형식을 확인해 주세요." : "주소 형식을 확인해 주세요.";
  return el.validationMessage;
}

export function ContactForm({ form, className }: { form: Form; className?: string }) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [done, setDone] = useState(false);

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    for (const el of Array.from(e.currentTarget.elements)) {
      if (!(el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement)) continue;
      if (el.willValidate && !el.checkValidity()) next[el.name] = errorText(el);
    }
    setErrors(next);
    setDone(Object.keys(next).length === 0);
    // 첫 오류 칸으로 이동
    const first = Object.keys(next)[0];
    if (first) e.currentTarget.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
  };

  // 다시 고치면 그 칸의 오류는 지운다
  const onInput = (e: FormEvent<HTMLFormElement>) => {
    const name = (e.target as HTMLInputElement).name;
    if (errors[name])
      setErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    setDone(false);
  };

  return (
    <form noValidate onSubmit={onSubmit} onInput={onInput} className={cn("flex flex-col", className)}>
      {/* 한글 제목과 영문 소제목은 글자 아래선(기준선)에 맞추고, 마름모는 줄 가운데(사용자 지시 12/14) */}
      <h2 className="flex items-center gap-[0.4em] text-display-2xs">
        <Diamond className="size-[0.45em] text-brand" />
        <span className="flex items-baseline gap-12 lg:gap-20">
          {form.title}
          <span className="text-body-xs text-muted">{form.en}</span>
        </span>
      </h2>

      <div className="mt-20 grid gap-20 lg:mt-32 lg:grid-cols-2 lg:gap-x-20 lg:gap-y-32">
        {form.fields.map((field) => {
          const id = `${form.id}-${field.name}`;
          const error = errors[field.name];
          return (
            <div key={field.name} className={cn("flex flex-col gap-8 text-body-m lg:text-body-s", field.wide && "lg:col-span-2")}>
              <label htmlFor={id} className="flex items-baseline justify-between gap-12">
                <span>{field.label}</span>
                <span className="text-right text-body-2xs">{field.en}</span>
              </label>
              <Control field={field} id={id} invalid={!!error} />
              {error && <p className="text-body-xs text-brand">{error}</p>}
            </div>
          );
        })}
      </div>

      {/* 모바일: 동의 줄 아래 오른쪽에 SEND / 데스크톱: 한 줄 양 끝 */}
      <div className="mt-16 flex flex-col items-end lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-col self-start">
          <label className="flex items-center gap-8 text-body-s lg:text-body-xs">
            <input
              type="checkbox"
              name="consent"
              required
              data-invalid={errors.consent ? "" : undefined}
              className="size-16 shrink-0 appearance-none border border-black bg-transparent transition-colors checked:border-brand checked:bg-brand focus-visible:outline-1 focus-visible:outline-brand data-[invalid]:border-brand"
            />
            {consentLabel}
          </label>
          {errors.consent && <p className="mt-4 text-body-xs text-brand">{errors.consent}</p>}
        </div>
        <div className="flex items-center gap-16">
          {done && (
            <p role="status" className="text-body-xs text-muted">
              전송 기능은 준비 중입니다.
            </p>
          )}
          {/* 호버: 검정 화살표 면이 왼쪽에서 밀고 들어오고 글자가 오른쪽으로 빠졌다 다시 들어온다(globals.css .button-sweep) */}
          <button
            type="submit"
            className="button-sweep flex h-32 items-center bg-brand px-20 text-display-2xs text-white lg:h-[2em] lg:px-[1.15em]"
          >
            <span>
              <span>SEND</span>
            </span>
          </button>
        </div>
      </div>
    </form>
  );
}
