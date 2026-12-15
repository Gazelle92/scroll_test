import { homeShowreel } from "@/data/home";

/**
 * 첫 로딩이 끝난 뒤, 브라우저가 한가할 때 아래쪽에서 곧 쓸 파일을 가장 낮은 우선순위로 미리 받아 캐시에 둔다
 * (rel=prefetch — 지금 화면을 그리는 데 방해되지 않는다). 데이터 절약 모드면 받지 않는다.
 * 히어로 이미지 15장은 로딩 화면에서 이미 받았고 푸터 사진 조각이 같은 캐시를 쓴다.
 * 쇼릴은 눌러야 재생되므로 포스터만 받아 두고 영상은 누를 때 받는다.
 */
export function warmCache() {
  const nav = navigator as Navigator & { connection?: { saveData?: boolean } };
  if (nav.connection?.saveData) return;
  const { media } = homeShowreel;
  const urls = [media.poster];
  const run = () =>
    urls.forEach((href) => {
      if (document.head.querySelector(`link[rel="prefetch"][href="${href}"]`)) return;
      const link = document.createElement("link");
      link.rel = "prefetch";
      link.href = href;
      document.head.append(link);
    });
  if ("requestIdleCallback" in window) requestIdleCallback(run, { timeout: 3000 });
  else setTimeout(run, 1500);
}
