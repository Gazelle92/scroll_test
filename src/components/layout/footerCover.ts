/**
 * 푸터는 본문(main) 뒤 화면 아래에 깔려 있어, 화면에 "들어와 있어도" 본문에 덮여 안 보일 수 있다.
 * 요소가 본문 아래로 드러난 비율(0~1)을 잰다: 화면 안이면서 본문 아랫변보다 아래인 부분.
 * 화면보다 큰 요소는 화면 높이만큼 드러나면 1(작은 화면에서도 다 드러난 것으로 본다).
 */
export function coveredFraction(el: Element) {
  const r = el.getBoundingClientRect();
  if (!r.height) return 0;
  const mainBottom = document.querySelector("main")?.getBoundingClientRect().bottom ?? 0;
  const shown = Math.min(r.bottom, window.innerHeight) - Math.max(r.top, mainBottom, 0);
  return Math.max(0, Math.min(1, shown / Math.min(r.height, window.innerHeight)));
}
