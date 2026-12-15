import { homeHeroImages } from "@/data/home";

/**
 * 히어로 터널 카드 배치 — 아트보드(데스크톱 1560×800, 모바일 360×340) 좌표. 카드는 세로 가운데 정렬이고,
 * 오른쪽 자리(slot) 0, 1, 2, …만 만들면 왼쪽은 좌우 대칭이다.
 * 한 자리 = [왼쪽 변 x, 오른쪽 변 x, 왼쪽 변 높이, 오른쪽 변 높이] — 원근으로 기운 사다리꼴.
 * 마지막 자리는 화면 밖(카드가 빠져나가고 새 카드가 들어오는 자리).
 *
 * 크기 비율(고객 피드백 11/16 "사이즈 크기 차이 비율 동일하게"): 가운데에서 바깥으로 갈수록
 * 보이는 카드 크기가 같은 배율(grow)로 커진다 — 가운데 바로 옆이 비슷하다가 세 번째부터 확 커지지 않는다.
 * - 각 카드의 안쪽 변 높이 = 가운데 높이 × grow^k ÷ 보이는 부분 평균 배율(첫 카드는 가운데 카드보다 한 단 앞)
 * - 바깥 변은 안쪽 변의 tilt배(원근 기울기), 화면 폭은 평균 높이 × 1.9(16:9 카드가 비스듬히 보이는 폭)
 * - 각 카드는 폭의 shown만큼 보이고 나머지는 바깥쪽 앞 카드 뒤로 숨는다(보이는 폭도 grow배씩 커진다)
 * - 첫 카드는 가운데 카드와 overlap만큼 겹쳐 맞닿은 변에 틈이 생기지 않는다.
 */
export type Quad = [xL: number, xR: number, hL: number, hR: number];
export type TunnelLayout = { w: number; h: number; overlap: number; slots: Quad[] };

function makeLayout(o: { w: number; h: number; cw: number; ch: number; grow: number; tilt: number; shown: number; overlap: number; count: number }): TunnelLayout {
  const slots: Quad[] = [[(o.w - o.cw) / 2, (o.w + o.cw) / 2, o.ch, o.ch]];
  const avg = 1 + ((o.tilt - 1) * o.shown) / 2; // 보이는 부분의 평균 높이 ÷ 안쪽 변 높이
  let x = (o.w + o.cw) / 2 - o.overlap;
  let a = (o.ch * o.grow) / avg;
  for (let k = 1; k <= o.count; k++) {
    const width = 1.9 * a * ((1 + o.tilt) / 2);
    slots.push([x, x + width, a, a * o.tilt]);
    x += width * o.shown;
    a *= o.grow;
  }
  return { w: o.w, h: o.h, overlap: o.overlap, slots };
}

export const TUNNEL_LAYOUTS = {
  // 가운데 320×180 + 좌우 4장씩 보임(5번째 자리는 화면 밖)
  desktop: makeLayout({ w: 1560, h: 800, cw: 320, ch: 180, grow: 1.25, tilt: 1.2, shown: 0.28, overlap: 12, count: 5 }),
  // 가운데 112×63 + 좌우 3장씩 보임(4번째 자리는 화면 밖)
  mobile: makeLayout({ w: 360, h: 340, cw: 112, ch: 63, grow: 1.3, tilt: 1.2, shown: 0.2, overlap: 3, count: 4 }),
} satisfies Record<string, TunnelLayout>;

/** 화면 폭(데스크톱 여부) → 배치 */
export const pickLayout = (wide: boolean) => (wide ? TUNNEL_LAYOUTS.desktop : TUNNEL_LAYOUTS.mobile);

/**
 * 펼침 때만 쓰는 바깥 자리(모션 시안 인트로 5 — 고객 피드백 12/15 "형태는 그대로, 양옆으로 10장씩 퍼지고
 * 더 넣은 카드는 펼쳐진 뒤 화면 밖으로 사라지게"). 같은 배치 규칙을 11자리까지 이어 만든 것 —
 * 0~4자리는 원래 배치와 같고, 그 바깥은 모두 화면 밖이다
 */
export const SPREAD_LAYOUTS = new Map<TunnelLayout, TunnelLayout>([
  [TUNNEL_LAYOUTS.desktop, makeLayout({ w: 1560, h: 800, cw: 320, ch: 180, grow: 1.25, tilt: 1.2, shown: 0.28, overlap: 12, count: 11 })],
  [TUNNEL_LAYOUTS.mobile, makeLayout({ w: 360, h: 340, cw: 112, ch: 63, grow: 1.3, tilt: 1.2, shown: 0.2, overlap: 3, count: 11 })],
]);

/**
 * 움직임(고객 인터랙션 레퍼런스 16차 "곡선 배치, 자리 사이 직선 이동"):
 * 덩어리째 계속 흐르지 않고, 카드마다 다음 자리까지 한 칸씩 이동한 뒤 잠깐 머문다.
 * 한 칸 = 머묾 HOLD → 이동 MOVE(시작·끝이 아주 부드러운 곡선) → 머묾 HOLD.
 * 이동 중 카드의 네 모서리는 다음 자리의 같은 모서리까지 직선으로 간다.
 */
const MOVE = 1.5; // 한 칸 이동 시간(고객 피드백 11/18: 2.7초 → 1.5초)
const HOLD = 0.38;
export const CYCLE = MOVE + 2 * HOLD;
/** 첫 시각 — 처음 머묾(HOLD)을 건너뛰어, 펼침이 끝나면 기다림 없이 바로 첫 칸 이동을 시작한다 */
export const START_CLOCK = HOLD / CYCLE;
const smoother = (t: number) => {
  const v = Math.min(1, Math.max(0, t));
  return v * v * v * (v * (v * 6 - 15) + 10);
};
/** 시간(한 칸 = 1) → 자리 위치(정수 사이를 머묾·이동 곡선으로) */
export const slotAt = (clock: number) => {
  const n = Math.floor(clock);
  return n + smoother(((clock - n) * CYCLE - HOLD) / MOVE);
};
/** 자리 위치 → 그 위치에 해당하는 시간(끌기를 놓은 뒤 자동 이동을 그 자리부터 이어 가기 위해) */
export const clockAt = (pos: number) => {
  const n = Math.floor(pos);
  const f = pos - n;
  let lo = 0, hi = 1;
  for (let k = 0; k < 30; k++) {
    const mid = (lo + hi) / 2;
    if (smoother((mid * CYCLE - HOLD) / MOVE) < f) lo = mid;
    else hi = mid;
  }
  return n + (lo + hi) / 2;
};

/**
 * 배경 빛 캔버스는 초당 60장까지만 그린다 — 천천히 번지는 빛은 120Hz 화면에서도 똑같이 보이고 그리기 비용은 절반이 된다.
 * (옆으로 움직이는 카드는 고르게 보이도록 매 프레임 그린다 — HeroTunnel)
 */
export const FRAME_MS = 1000 / 60 - 1.5;
/** 저사양 단계(heroStage.lowPower ≥ 1)에서 카드·배경을 그리는 최소 간격 — 초당 30장 */
export const LOW_FRAME_MS = 1000 / 30 - 1.5;

/** 자리 s(소수, 가운데 0, 오른쪽 +)의 사다리꼴 — 이웃 자리 사이는 모서리마다 직선. 왼쪽(s < 0)은 좌우 대칭 */
export function quadAt(l: TunnelLayout, s: number, out: Quad): Quad {
  const { slots } = l;
  const x = Math.min(slots.length - 1, Math.abs(s));
  const i = Math.min(slots.length - 2, Math.floor(x));
  const u = x - i;
  for (let k = 0; k < 4; k++) out[k] = slots[i][k] + (slots[i + 1][k] - slots[i][k]) * u;
  if (s < 0) {
    const [xL, xR, hL, hR] = out;
    out[0] = l.w - xR;
    out[1] = l.w - xL;
    out[2] = hR;
    out[3] = hL;
  }
  return out;
}

/**
 * 히어로 무대 상태 — HeroIntro(GSAP 타임라인)가 쓰고 HeroTunnel(매 프레임)이 읽는다.
 * - collapse: 펼치기 전 겹친 카드의 크기(가운데 카드 대비) — 로딩 상자 크기에서 시작해 확 커진다
 * - unfold[k]: 가운데에서 k번째 카드의 펼침 정도(0 = 겹친 자리·크기, 1 = 제자리)
 * - speed: 자동 이동 속도 배율(0 → 1로 부드럽게 올려 펼침과 이어 붙인다)
 */
export const heroStage = {
  collapse: 1,
  unfold: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1], // 펼침 때 좌우 10장(인트로 5)까지
  speed: 0,
  /**
   * 종이 효과(모션 시안 인트로 2·3 — 고객 피드백 12/15, premotio 참고). 0: 없음(실제 Home)
   * 1 Paper: 카드가 늘 아주 살짝 휜 종이이고, 움직이는 빠르기만큼 가운데가 먼저 가고 위아래 꼭짓점이 살짝 뒤따라온다(단단하게, 출렁임 거의 없음)
   * 2 Wave: 1에 더해 카드가 늘 천처럼 잔잔히 물결치고, 빨리 움직일수록 물결이 커진다
   */
  paper: 0,
  /** 흩날림(모션 시안 인트로 5): 펼칠 때 카드가 종이처럼 뒤에서 앞으로 펄럭이며 날아와 앉는다. 0: 없음 */
  flutter: 0,
  /** 흩어지기(모션 시안 인트로 6): 펼칠 때 화면 밖으로 날아가는 바깥 카드가 위아래로 들쭉날쭉 흩어진다. 0: 없음 */
  scatter: 0,
  /**
   * 마우스·터치 드래그 — held 동안 끈 만큼(pending, 자리 단위) 그대로 돌고 자동 이동은 멈춘다.
   * 놓으면 마지막 속도(velocity, 자리/초)로 관성 있게 미끄러지다 자동 이동(auto 0 → 1)으로 돌아간다.
   */
  drag: { held: false, pending: 0, velocity: 0, auto: 1 },
  /** 프레임이 멈춘 상태(동작 줄이기)에서 드래그할 때 한 장 다시 그리기 */
  invalidate: () => {},
  /** 카드 렌더러(WebGPU 또는 WebGL) 준비 — 로딩 화면이 기다린다 */
  ready: Promise.resolve(),
  markReady: () => {},
  /**
   * 저사양 단계(고객사 Windows PC에서 버벅임 — 11/25). 한 번 올라가면 내려가지 않는다(다른 페이지에 다녀와도 유지).
   * 0: 보통
   * 1: 히어로가 초당 45장을 못 그림 → 카드 해상도 1배, 카드·배경 초당 30장, 배경 해상도 조금 낮춤
   * 2: 그래픽 가속 없음(소프트웨어 렌더링) → 카드 해상도 0.75배, 배경 해상도 더 낮춤
   */
  lowPower: 0,
  lowPowerListeners: new Set<() => void>(),
  setLowPower(level: number) {
    if (level <= this.lowPower) return;
    this.lowPower = level;
    this.lowPowerListeners.forEach((f) => f());
  },
  reset(intro: boolean, collapse = 1) {
    this.collapse = collapse;
    this.unfold = this.unfold.map(() => (intro ? 0 : 1));
    this.speed = 0;
    this.drag = { held: false, pending: 0, velocity: 0, auto: 1 };
    this.ready = new Promise<void>((resolve) => (this.markReady = resolve));
  },
};

/**
 * 펼치기 전(모든 카드가 가운데에 겹친 상태) 맨 위에 보이는 카드의 이미지 번호 — 로딩 상자의 마지막 이미지.
 * 겹친 카드 중 가장 바깥 자리(±(n-1))가 위에 그려지고, 같은 깊이면 오른쪽 카드가 위다(HeroTunnel 그리는 순서).
 * 그래서 로딩 마지막 이미지가 펼칠 때 오른쪽 맨 끝으로 간다(고객 피드백). 그 카드의 이미지 번호는 n-1이다
 * (펼침 때 바깥 카드를 더 날리면 spreadTo — 오른쪽 맨 끝 카드 번호와 같다).
 */
export function stackTopImage(l: TunnelLayout, spreadTo = 0) {
  const n = l.slots.length - 1;
  // 펼침 때 바깥 카드를 더 날리면(spreadTo) 맨 위는 오른쪽 맨 끝으로 날아가 사라지는 카드
  return (spreadTo > n - 1 ? spreadTo : n - 1) % homeHeroImages.length;
}

/**
 * 카드 이미지 한 장 — 받은 파일(blob)과, 메인 스레드 밖에서 미리 디코딩한 비트맵(준비되면 bitmap이 채워진다).
 * 다른 크기가 필요하면 blob에서 바로 줄여 만든다(비트맵을 다시 줄이면 메인 스레드에서 해 끊긴다).
 */
export type HeroFrame = { blob: Promise<Blob | undefined>; bitmap?: ImageBitmap; ready: Promise<ImageBitmap | undefined> };

let frames: HeroFrame[] | undefined;
/**
 * 카드 이미지 15장 — 한 번만 받아 로딩 화면(진행률·컷)과 셰이더 텍스처가 함께 쓴다.
 * createImageBitmap으로 디코딩을 메인 스레드 밖에서 끝내 두어, 그리거나 GPU에 올릴 때 화면이 멈추지 않는다
 * (<img>를 그대로 올리면 그 순간 디코딩하느라 로딩 중 0.1초씩 끊겼다). 실패한 장은 bitmap 없이 넘어간다.
 */
export function heroFrames() {
  frames ??= homeHeroImages.map(({ src }) => {
    const blob = fetch(src)
      .then((r) => (r.ok ? r.blob() : undefined))
      .catch(() => undefined);
    const frame: HeroFrame = {
      blob,
      ready: blob
        .then((b) => (b ? createImageBitmap(b) : undefined))
        .then((bitmap) => (frame.bitmap = bitmap))
        .catch(() => undefined),
    };
    return frame;
  });
  return frames;
}
