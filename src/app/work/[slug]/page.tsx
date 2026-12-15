import { notFound } from "next/navigation";
import { WorkDetailView } from "@/components/work/WorkDetail";
import { workItems } from "@/data/work";
import { workDetails } from "@/data/workDetail";

/** 상세가 있는 작품만 미리 만든다(지금은 첫 작품) — 추후 CMS 목록으로 교체 */
export function generateStaticParams() {
  return Object.keys(workDetails).map((slug) => ({ slug }));
}

// 대기 화면(Suspense) 없이 상세가 다 준비되면 한 번에 바꾼다 — 그래야 목록 썸네일이 상세 맨 위 영상으로
// 이어지는 화면 전환(View Transitions)이 한 장면으로 이어진다. 미리 만든 정적 페이지라 기다림은 거의 없다
export const instant = false;

export async function generateMetadata({ params }: PageProps<"/work/[slug]">) {
  const { slug } = await params;
  const item = workItems.find((it) => it.slug === slug);
  return { title: item ? `${item.title} — Work — MediaALT` : "Work — MediaALT" };
}

export default async function Page({ params }: PageProps<"/work/[slug]">) {
  const { slug } = await params;
  const item = workItems.find((it) => it.slug === slug);
  const detail = workDetails[slug];
  if (!item || !detail) notFound();
  return <WorkDetailView item={item} detail={detail} />;
}
