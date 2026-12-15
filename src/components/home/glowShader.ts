/*
 * 히어로·로딩 공용 배경 셰이더 (WebGL2)
 * - 아래쪽 빛 덩어리(가로·세로 퍼짐) + 위로 솟는 기둥, 좌우로 갈라지는 두 덩어리(젤리처럼 늘어났다 붙음).
 * - 도메인 워핑 노이즈로 경계가 출렁이며 번지고, 색은 검정 → 짙은 빨강 → 브랜드 오렌지(노랑·연한 주황 거의 없음).
 * - 첫 등장 뒤 기본 자세(FOLLOW_REST)는 고객 참고 이미지(11/18)를 위아래로 뒤집은 모양: 아래쪽은 오렌지,
 *   오른쪽 가장자리를 따라 오렌지가 올라오고, 왼쪽 위·가운데 위는 넓은 검정.
 * - 로딩 중에는 아래쪽 빛 띠가 서서히 차오르는 키 몇 개를 한 곡선(glowAt)으로 이어 재생한다(HeroIntro가 매 프레임 읽는다).
 * - 카드가 펼쳐질 때는 가운데가 볼록 솟아오른 뒤(GLOW_RISE) 기본 자세로 번져 간다.
 */

export const VERT = `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;

export const FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform float uDx, uDy;   // 아래쪽 돔(동그라미)의 가로·세로 퍼짐
uniform float uCx, uCh;   // 돔에서 위로 솟는 기둥의 폭·높이
uniform float uBright;    // 밝기(색 단계 이동)
uniform float uWarp;      // 경계 출렁임 세기
uniform float uVig;       // 상단 어둡게(0~1)
uniform float uCy;        // 빛 중심 높이(0=화면 아래)
uniform float uOx;        // 빛 중심의 가로 이동(0=가운데) — 변형 모션용
uniform float uSp;        // 좌우 분리 간격(0=하나). 왼쪽 덩어리가 더 크고 오른쪽은 작다
uniform float uWob;       // 분리 스프링의 속도 — 움직이는 쪽으로 덩어리가 늘어나고 위아래는 눌린다
uniform float uIntensity; // 전체 밝기(첫 화면에서 0에서 켜진다)
uniform vec2 uMouse;      // 마우스 위치 — p 좌표(가운데 0, 아래 0)
uniform float uHover;     // 마우스 반응 세기 0~1(0이면 기본 화면과 같다)
uniform float uStir;      // 마우스 움직임 빠르기 0~1 — 빠를수록 커서 주변 경계가 더 출렁인다
out vec4 outColor;

vec2 hash2(vec2 p) {
  p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
  return -1.0 + 2.0 * fract(sin(p) * 43758.5453);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(dot(hash2(i), f), dot(hash2(i + vec2(1, 0)), f - vec2(1, 0)), u.x),
             mix(dot(hash2(i + vec2(0, 1)), f - vec2(0, 1)), dot(hash2(i + vec2(1, 1)), f - vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) {
  float s = 0.0, a = 0.5;
  for (int i = 0; i < 3; i++) { s += a * noise(p); p *= 2.03; a *= 0.5; }
  return s;
}
// 부드러운 최댓값: 두 빛이 맞닿는 곳에 각진 골 대신 둥글게 차오른 살이 생긴다(젤리처럼 붙음)
float smax(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / k;
  return max(a, b) + h * h * k * 0.25;
}
// 색 단계(고객 피드백 11/18·11/20 — 노랑·연한 주황 없이 포인트 컬러인 브랜드 오렌지가 넓게): 검정 → 짙은 적갈색 → 짙은 빨강
// → 브랜드 오렌지. 가장 밝은 곳도 사이트 오렌지(#FA4E0A)와 똑같다(11/24 지시). 넓은 간격으로 길게 이어 경계가 부드럽게 번진다.
vec3 ramp(float t) {
  vec3 c0 = vec3(0.0);
  vec3 c1 = vec3(0.1, 0.008, 0.0);    // 짙은 적갈색(검정에 가깝게 — 검정 면적이 넉넉해 보이게)
  vec3 c2 = vec3(0.6, 0.07, 0.0);     // 짙은 빨강
  vec3 c3 = vec3(0.98, 0.306, 0.039); // 브랜드 오렌지 #FA4E0A
  if (t < 0.25) return mix(c0, c1, max(t, 0.0) / 0.25);
  if (t < 0.52) return mix(c1, c2, (t - 0.25) / 0.27);
  return mix(c2, c3, min(1.0, (t - 0.52) / 0.26));
}
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;          // 0..1, 아래가 0
  float asp = uRes.x / uRes.y;
  vec2 p = vec2((uv.x - 0.5) * asp, uv.y);
  // 가로 이동은 데스크톱 화면비(약 1.75) 기준 값 — 세로로 긴 화면에서는 화면 폭만큼 줄여 빛이 화면 밖으로 나가지 않게
  float ox = uOx * min(1.0, asp / 1.75);

  // 천천히 흐르는 도메인 워핑 → 경계가 출렁이며 번진다
  float t = uTime;
  vec2 w = vec2(fbm(p * 1.4 + vec2(0.0, t * 0.11)), fbm(p * 1.4 + vec2(4.7, -t * 0.09)));
  vec2 q = p + w * uWarp;

  // 마우스 반응: 커서 쪽으로 빛이 끌려와 번지고(당김), 커서 자리에 은은한 오렌지 빛이 따라다니며,
  // 빨리 움직이면 그 주변 경계가 더 출렁인다
  vec2 md = p - uMouse;
  float infl = uHover * exp(-dot(md, md) / 0.32);
  q -= (q - vec2(ox, uCy)) * infl * 0.22;
  q += w * infl * uStir * 1.2;

  // 좌우 분리: 중심에서 왼쪽·오른쪽으로 갈라진 두 덩어리(분리 0이면 하나와 같다)
  float sR = mix(1.0, 0.72, smoothstep(0.0, 0.67, uSp)); // 오른쪽 덩어리 크기 비율
  vec2 cl = vec2(ox - uSp, uCy), cr = vec2(ox + uSp, uCy);
  // 젤리 늘어남: 빠르게 벌어지거나 모일수록 가로로 늘고 세로로 눌린다(부피 유지)
  float wv = uWob * uWob;
  float sx = 1.0 + 0.35 * wv / (wv + 0.08); // 속도 0 근처에서도 꺾임 없이 매끈하게 변한다
  vec2 squash = vec2(1.0 / sx, sqrt(sx));
  vec2 dl = (q - cl) * squash;
  vec2 dr = (q - cr) / sR * squash;
  float gl = exp(-(dl.x * dl.x) / (uDx * uDx) - (dl.y * dl.y) / (uDy * uDy));
  float gr = exp(-(dr.x * dr.x) / (uDx * uDx) - (dr.y * dr.y) / (uDy * uDy));
  // 젤리처럼 늘어나는 목: 두 덩어리 사이를 잇는 띠가 벌어질수록 가운데부터 가늘어지다
  // 멀어지면 끊기고, 다시 다가오면 가는 실로 먼저 이어진 뒤 굵어지며 합쳐진다
  vec2 ab = cr - cl;
  float hb = clamp(dot(q - cl, ab) / max(dot(ab, ab), 1e-4), 0.0, 1.0);
  vec2 bd = q - (cl + ab * hb);
  float stretch = smoothstep(0.05, 0.9, uSp);
  float mid = 1.0 - pow(abs(2.0 * hb - 1.0), 1.6);           // 가운데일수록 1
  float neck = mix(mix(1.0, sR, hb), mix(0.9, 0.05, stretch * stretch * (3.0 - 2.0 * stretch)), mid);
  float wy = uDy * neck;
  float bridge = exp(-dot(bd, bd) / (wy * wy))
               * smoothstep(0.0, 0.12, uSp)                    // 붙어 있을 땐 덩어리 자체가 목
               * (1.0 - smoothstep(0.88, 0.98, uSp));          // 실처럼 끝까지 늘어나다 툭 끊긴다
  float dome = smax(smax(gl, gr, 0.5), bridge, 0.5);
  float pl = exp(-(dl.x * dl.x) / (uCx * uCx) - (dl.y * dl.y) / (uCh * uCh));
  float pr = exp(-(dr.x * dr.x) / (uCx * uCx) - (dr.y * dr.y) / (uCh * uCh));
  float pillar = smax(pl, pr, 0.5);
  // 돔 + 기둥: 둘을 부드럽게 합쳐(screen 합성) 꽃병처럼 위로 솟는 모양을 만든다
  float f = 1.0 - (1.0 - dome) * (1.0 - pillar);
  // 위 가운데의 어둠 원(가로로 넓은 타원): 커지면서 빛을 양옆·아래로 밀어 U자 → 아래 띠가 된다
  f += 0.06 * fbm(q * 2.6 - t * 0.15);       // 빛 안쪽의 은은한 결
  f += uHover * 0.1 * exp(-dot(md, md) / 0.14) * (1.0 + 0.5 * uStir); // 커서를 따라다니는 빛(검정이 사라지지 않게 은은하게)
  // 상단을 어둡게(비네팅): 밝기를 직접 곱하지 않고 색 단계를 낮춰서
  // 노란빛이 탁한 회갈색이 되지 않고 붉은색 → 검정으로 자연스럽게 식는다
  float vig = mix(1.0, mix(0.12, 1.0, smoothstep(1.05, 0.25, uv.y)), clamp(uVig, 0.0, 1.0));
  // 대비(고객 피드백 11/12·11/16): 어두운 쪽은 더 검게 눌러 검정 영역을 넓히고, 밝은 쪽은 그대로 두어
  // 검정 → 브랜드 오렌지의 경계가 또렷하게 보이게 한다
  float lv = f * uBright * vig;
  vec3 col = ramp(pow(max(lv, 0.0), 2.0));

  // 미세 그레인으로 그라데이션 밴딩 방지
  col += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 180.0;
  outColor = vec4(max(col * uIntensity, 0.0), 1.0);
}
`;

export type GlowParams = {
  dx: number; dy: number; cx: number; ch: number; bright: number; warp: number; vig: number;
  cy: number; ox: number; sp: number;
};
export const GLOW_KEYS = ["dx", "dy", "cx", "ch", "bright", "warp", "vig", "cy", "ox", "sp"] as const;

const base: GlowParams = { dx: 0.34, dy: 0.36, cx: 0.05, ch: 0.05, bright: 0.88, warp: 0.1, vig: 1, cy: 0.02, ox: 0, sp: 0 };

/**
 * 첫 등장 뒤 반복 대신 커서를 따라 움직일 때의 기본 자세 — 고객 참고 이미지(11/18)를 위아래로 뒤집은 모양(고객 요청):
 * 아래쪽 가득 오렌지(오른쪽 아래가 가장 밝음), 오른쪽 가장자리를 따라 오렌지가 위까지 올라오고,
 * 왼쪽 위·가운데 위는 넉넉한 검정(빛 중심을 오른쪽 아래에 두고 넓게 퍼뜨림, 상단 어둡게는 끔).
 * 커서 위치·빠르기에 따라 이 값에서 크게 벗어났다가 스프링으로 출렁이며 돌아온다(HeroIntro).
 * 고객 피드백 12/9(오렌지가 화면 반 이상 → 블랙이 메인, 오렌지는 포인트): 빛 중심을 내리고 세로 퍼짐·기둥 높이를 줄여
 * 데스크톱 오렌지 면적 약 42% → 21%, 검정 43% → 68%.
 */
export const FOLLOW_REST: GlowParams = { ...base, cy: -0.04, ox: 0.62, dx: 1.6, dy: 0.34, cx: 0.38, ch: 0.62, bright: 1.0, warp: 0.18, vig: 0 };
/** 동작 줄이기 설정에서 보여 줄 한 장면 — 기본 자세 그대로 */
export const GLOW_STILL: GlowParams = { ...FOLLOW_REST };
/**
 * 카드가 펼쳐지는 순간의 자세(고객 피드백 11/24: 오른쪽만 튀어나오지 말고 가운데가 볼록 솟으며 번지게) —
 * 화면 아래 가운데에서 빛이 둥글게 솟아오른다. HeroIntro가 펼침 직후 잠시 이 자세를 목표로 삼았다가 기본 자세로 번져 간다.
 * 로딩 끝 빛 띠와 함께 12/9 피드백(검정 메인)에 맞춰 높이를 조금 낮췄다.
 */
export const GLOW_RISE: GlowParams = { ...base, cy: -0.02, ox: 0, dx: 1.6, dy: 0.36, cx: 0.48, ch: 0.7, bright: 1.03, warp: 0.22, vig: 0 };

/**
 * 로딩 중 배경(고객 피드백 11/20: 동그란 모양이 이리저리 바뀌다 확 커지는 게 부자연스러움):
 * 화면 아래를 따라 넓고 낮은 빛 띠 하나가 어둠 속에서 서서히 차오르고, 끝 무렵 가운데가 살짝 볼록해진다.
 * 카드가 펼쳐지는 순간 그 볼록한 가운데가 솟아오른다(GLOW_RISE). 둥근 덩어리·어둠 원은 쓰지 않는다.
 * 시각은 상대값 — HeroIntro가 로딩 시간에 맞춰 늘이고 줄인다.
 */
const band = (o: Partial<GlowParams>): GlowParams => ({ ...base, cy: -0.1, ox: 0, dx: 1.6, dy: 0.22, cx: 0.06, ch: 0.06, bright: 0.85, warp: 0.16, vig: 0, ...o });
type Key = { t: number; v: GlowParams };
const track: Key[] = [
  { t: 0, v: band({}) },
  { t: 1, v: band({ dx: 1.8, dy: 0.32, bright: 0.97 }) },
  { t: 2, v: band({ dx: 1.9, dy: 0.34, bright: 1.0, cx: 0.2, ch: 0.3, cy: -0.06 }) },
  // 재생하지 않는 끝 기울기 — 가운데가 솟는 쪽으로 계속 흐르는 속도를 스프링이 이어받는다
  { t: 3, v: GLOW_RISE },
];

export const GLOW_START: GlowParams = { ...track[0].v };
/** 첫 등장이 끝나는 시각(상대값) — 이후 커서를 따른다 */
export const GLOW_INTRO_END = track[track.length - 2].t;

/**
 * 기울기 제한
 * - 한쪽이 평평하면 0(평평한 구간에서 넘쳤다 돌아오는 떨림 방지), 같은 방향이면 구간 기울기의 3배까지.
 * - 꼭짓점(방향이 바뀌는 키)은 0으로 두면 모든 값이 같은 순간에 서서 화면이 멈춰 보이므로,
 *   양쪽 기울기 평균의 TURN 비율만큼 속도를 남겨 키를 살짝 지나며 부드럽게 돈다(값마다 도는 순간이 어긋나 멈춤 없음).
 */
const TURN = 0.8;
const limit = (m: number, l: number, r: number) =>
  l * r < 0 ? m * TURN : l * r === 0 ? 0 : Math.sign(m) * Math.min(Math.abs(m), 3 * Math.abs(l), 3 * Math.abs(r));
let seg = 0; // 직전 구간(대부분 같은 구간이라 처음부터 찾지 않는다)

/**
 * 시각 t(초)의 배경 모양. 키 사이는 앞뒤 구간 시간을 반영한 기울기의 허밋 곡선이라
 * 구간 길이가 달라도 속도가 이어지고, 기울기를 제한해 키 사이에서 넘쳤다 돌아오는 떨림이 없다.
 */
export function glowAt(t: number, out: GlowParams) {
  const last = track.length - 2;
  if (seg > last || t < track[seg].t) seg = 0;
  while (seg < last && t >= track[seg + 1].t) seg++;
  const i = seg;
  const a = track[Math.max(0, i - 1)], b = track[i], c = track[i + 1], d = track[Math.min(track.length - 1, i + 2)];
  const h = c.t - b.t;
  const hPrev = Math.max(1e-3, b.t - a.t), hNext = Math.max(1e-3, d.t - c.t);
  const u = Math.min(1, Math.max(0, (t - b.t) / h));
  const u2 = u * u, u3 = u2 * u;
  const h00 = 2 * u3 - 3 * u2 + 1, h10 = u3 - 2 * u2 + u, h01 = -2 * u3 + 3 * u2, h11 = u3 - u2;
  for (const key of GLOW_KEYS) {
    const s0 = (b.v[key] - a.v[key]) / hPrev, s1 = (c.v[key] - b.v[key]) / h, s2 = (d.v[key] - c.v[key]) / hNext;
    const m1 = limit((c.v[key] - a.v[key]) / (hPrev + h), s0, s1);
    const m2 = limit((d.v[key] - b.v[key]) / (h + hNext), s1, s2);
    out[key] = h00 * b.v[key] + h10 * h * m1 + h01 * c.v[key] + h11 * h * m2;
  }
  out.dx = Math.max(0.05, out.dx);
  out.dy = Math.max(0.05, out.dy);
  out.cx = Math.max(0.02, out.cx);
  out.ch = Math.max(0.02, out.ch);
}
