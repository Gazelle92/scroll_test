/**
 * 이미지 컷 빠르기
 * - 홈 로딩 상자(HeroIntro): 처음 세 컷은 기존 빠르기(210ms — 고객 예시 Loading.mp4의 7프레임 약 234ms보다 10% 빠르게, 11/24)로
 *   가다가, 점점 빨라져 50ms(화면 3프레임)까지 가속한 뒤 펼친다(고객 피드백 12/9: 컷이 점점 많아지며 빨라져야 펼침이 극적).
 *   컷 길이 = 210 − 160 × (1 − (1 − u)^2.5), u = 가속 구간 진행률 — 22컷, 합계 약 2.37초가 최소 로딩 시간이다.
 * - 푸터 로고 사진(FooterLogo): 210ms에서 살짝 빠르게 170ms(고객 피드백 12/9).
 */
const IMAGE_CUT_MS = 210;
const CUT_FAST_MS = 50;
const CUT_COUNT = 22;
const CUT_HOLD = 3; // 기존 빠르기로 가는 처음 컷 수

/** 로딩 상자 컷마다의 길이(ms) — 마지막 컷이 펼침 직전 맨 위 카드 이미지다 */
export const LOADING_CUTS = Array.from({ length: CUT_COUNT }, (_, k) => {
  if (k < CUT_HOLD) return IMAGE_CUT_MS;
  const u = (k - CUT_HOLD + 1) / (CUT_COUNT - CUT_HOLD);
  return Math.round(IMAGE_CUT_MS - (IMAGE_CUT_MS - CUT_FAST_MS) * (1 - (1 - u) ** 2.5));
});

/** 로딩이 최소 시간보다 길어지면 가장 빠른 컷(50ms)으로 이어 간다. 박자 경계(ms) k번째 = 컷 k가 시작하는 시각 */
const edges = [0];
export function cutEdge(k: number) {
  while (edges.length <= k) {
    const i = edges.length - 1;
    edges.push(edges[i] + (LOADING_CUTS[i] ?? CUT_FAST_MS));
  }
  return edges[k];
}
/** 시각 t(ms)에 보이는 컷 번호 */
export function cutAt(t: number) {
  let k = 0;
  while (cutEdge(k + 1) <= t) k++;
  return k;
}

export const FOOTER_CUT_MS = 170;
