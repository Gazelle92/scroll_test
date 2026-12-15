/* 임시 토큰 확인 페이지 — Home 퍼블리싱 시 교체 */

const typeScale = [
  { cls: "font-display text-display-l", name: "display-l", sample: "Beyond Results" },
  { cls: "font-display text-display-m", name: "display-m", sample: "Specialize in" },
  { cls: "font-display text-display-s", name: "display-s", sample: "Team" },
  { cls: "font-display text-display-xs", name: "display-xs", sample: "BTGEN" },
  { cls: "font-display text-display-2xs", name: "display-2xs", sample: "Hits" },
  { cls: "text-body-xl", name: "body-xl", sample: "처음 만나는 순간부터 더 나은 경험은 시작됩니다." },
  { cls: "text-body-l", name: "body-l", sample: "Brand Film · 기업 홍보 영상" },
  { cls: "text-body-m", name: "body-m", sample: "기획부터 촬영, 편집, 후반 작업까지" },
  { cls: "text-body-s", name: "body-s", sample: "Showreel · Privacy Policy" },
  { cls: "text-body-xs", name: "body-xs", sample: "© MediaALT. All rights reserved." },
  { cls: "text-body-2xs", name: "body-2xs", sample: "Company / Organization" },
];

const colors = [
  { cls: "bg-brand", name: "brand #FA4E0A" },
  { cls: "bg-black", name: "black #000000" },
  { cls: "bg-white", name: "white #FFFFFF" },
  { cls: "bg-bg border border-black", name: "bg #E5E5E5" },
  { cls: "bg-muted", name: "muted #999999" },
];

const spacing = [
  ["4", "w-4"], ["8", "w-8"], ["12", "w-12"], ["16", "w-16"], ["20", "w-20"],
  ["24", "w-24"], ["32", "w-32"], ["40", "w-40"], ["48", "w-48"], ["64", "w-64"],
  ["80", "w-80"], ["96", "w-96"], ["120", "w-120"], ["160", "w-160"], ["200", "w-200"],
] as const;

export const metadata = { title: "Tokens — MediaALT", robots: { index: false } };

export default function TokenPreview() {
  return (
    <div className="container-narrow py-section">
      <p className="text-body-s text-muted">MediaALT design tokens — preview</p>

      <section className="mt-40 flex flex-col gap-24">
        {typeScale.map((t) => (
          <div key={t.name} className="flex flex-col gap-4 border-t border-black pt-12">
            <span className="text-body-xs text-brand">{t.name}</span>
            <span className={t.cls}>{t.sample}</span>
          </div>
        ))}
      </section>

      <section className="mt-80 grid grid-cols-2 gap-16 md:grid-cols-5">
        {colors.map((c) => (
          <div key={c.name} className="flex flex-col gap-8">
            <div className={`aspect-square ${c.cls}`} />
            <span className="text-body-s">{c.name}</span>
          </div>
        ))}
      </section>

      <section className="mt-80 flex flex-col gap-8">
        {spacing.map(([px, cls]) => (
          <div key={px} className="flex items-center gap-16">
            <span className="w-40 text-body-s text-muted">{px}</span>
            <div className={`h-8 bg-brand ${cls}`} />
          </div>
        ))}
      </section>

      <section className="mt-80 grid-layout">
        <div className="col-span-full flex items-center gap-8 text-body-s text-muted">
          <span className="inline-block size-8 rotate-45 bg-brand" aria-hidden />
          grid — 4 / 8 / 12 columns
        </div>
      </section>
    </div>
  );
}
