"use client";

import { gsap } from "gsap";
import { useLenis } from "lenis/react";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { cutAt, cutEdge, LOADING_CUTS } from "@/lib/imageCut";
import { warmCache } from "@/lib/warmCache";
import { arrivedByNavigation } from "@/lib/appState";
import { applyIntroStyle, introLoading, readIntroStyle, type IntroStyle } from "./introStyles";
import { FRAME_MS, heroFrames, heroStage, LOW_FRAME_MS, pickLayout, stackTopImage, TUNNEL_LAYOUTS } from "./tunnelStage";
import { FOLLOW_REST, FRAG, GLOW_INTRO_END, GLOW_KEYS as KEYS, GLOW_RISE, GLOW_START, GLOW_STILL, VERT, glowAt, type GlowParams } from "./glowShader";

/**
 * 히어로 장면 + 첫 진입 로딩
 * - 배경: 레퍼런스(43433424.mp4)와 같은 흐름·시간·가속으로 한 번 등장한다.
 *   돔 동그라미 → 위로 솟는 기둥(꽃병) → 화면 가득 → 위 가운데 어둠 원이 커지며 U자 → 아래 둥근 띠
 *   → 다시 동그라미로 모인다. 키프레임을 곡선으로 이어 멈춤·끊김이 없고, 구간 시간을 모양 변화량에 맞춰 빠르기 편차가 작다.
 * - 첫 화면부터 겹친 카드 맨 위 이미지(poster)를 보여 주고, 셰이더 카드가 같은 장면을 이어받는다.
 * - 로딩(새로고침·첫 진입 때만, 고객 Loading 영상 11/16): 가운데 카드 자리의 작은 상자 안에서 이미지가 컷마다 바뀌고,
 *   그 위를 덮은 주황 상자(밝은 쪽만 비치는 lighten 합성)가 진행률만큼 왼쪽부터 걷히며 상자가 서서히 커진다.
 *   컷은 처음엔 기존 빠르기로 가다가 점점 빨라진다(고객 피드백 12/9 — 가속 끝에 펼쳐져 극적으로, lib/imageCut).
 *   이미지는 히어로 카드 15장만 돌려 쓴다(반복 허용 — 사용자 지시 12/14).
 *   다 받으면 사진이 바뀌는 박자 그대로 마지막 이미지가 한 박자 보인 뒤, 다음 박자에 그 이미지가 맨 위에 겹친
 *   카드들이 바깥 끝 카드부터 시간차로 쫙 펼쳐지며 확 커진다(엇박 없음).
 * - 동작 줄이기 설정이면 움직임 없이 아래 둥근 띠 한 장면만 보여준다.
 * - 첫 등장 한 바퀴 뒤에는 반복하지 않고 커서를 따라 빛 전체가 크게 요동친다:
 *   커서 가로 위치 → 빛 중심이 좌우로 이동, 높이 → 기둥이 솟고 퍼짐, 빠르기 → 좌우로 찢어지듯 늘어남.
 *   모든 값이 스프링으로 따라가 출렁이며 멈춘다. 커서가 없으면(터치 등) 기본 자세로 돌아간다.
 */

let played = false;

/** 최소 로딩 시간 — 가속하는 사진 컷 22박자의 합(약 2.37초). 막대가 다 차는 순간이 사진이 바뀌는 박자와 겹친다 */
const MIN_LOADING_MS = cutEdge(LOADING_CUTS.length);
const MAX_LOADING_MS = 8000;
/**
 * 로딩 상자 크기(가운데 카드 대비): 처음 → 다 받았을 때. 진행률에 맞춰 일정하게 서서히 커지고,
 * 펼칠 때 카드들이 이 크기에서 출발해 확 커진다(고객 피드백: 크기 대비로 더 극적으로)
 */
const LOAD_FROM = 0.4;
const LOAD_TO = 0.7;
/**
 * 다 받은 뒤 진행 막대가 남은 만큼 차는 최대 시간, 카드 한 장이 펼쳐지는 시간, 바깥 카드부터 다음 카드까지의 시간차(초).
 * 전체 펼침 = SPREAD_DURATION + (바깥 카드 번호) × SPREAD_GAP — 데스크톱 약 1.4초, 모바일 약 1.3초
 */
/** 받는 게 늦었을 때 남은 막대가 평소 빠르기로 차는 최대 시간 — 다 차는 순간 바로 펼친다(멈춤 없음, 고객 피드백 11/20) */
const FILL_MAX = 0.25;
const SPREAD_DURATION = 1.08; // 0.9초에서 20% 느리게(고객 피드백 11/18)
const SPREAD_GAP = 0.084;
/** 펼침 순간 배경이 가운데로 솟은 자세를 유지하는 시간, 그 뒤 기본 자세로 번져 가는 시간(초) */
const RISE_HOLD = 0.8;
const RISE_BLEND = 2.6;
/** 카드가 다 펼쳐진 것으로 보이는 시점(가운데 카드 95%, 곡선 시간의 70%)에서 자동 이동을 시작하기까지 기다리는 시간(초) */
const SLIDE_DELAY = 0.5;
/**
 * 펼침 곡선 — 참고 영상(30fps)에서 잰 모양: 살짝 부풀며 출발해 앞쪽 1/3 무렵 절반,
 * 그 뒤 길게 제자리로 부드럽게 들어앉는다. cubic-bezier(0.4, 0, 0.1, 1)
 */
const spreadEase = (x: number) => {
  const [x1, y1, x2, y2] = [0.4, 0, 0.1, 1];
  const at = (u: number, a: number, b: number) => 3 * a * u * (1 - u) ** 2 + 3 * b * u * u * (1 - u) + u ** 3;
  let lo = 0, hi = 1;
  for (let k = 0; k < 24; k++) {
    const mid = (lo + hi) / 2;
    if (at(mid, x1, x2) < x) lo = mid;
    else hi = mid;
  }
  return at((lo + hi) / 2, y1, y2);
};

/** 셰이더에 넘기는 마우스 상태 — 위치는 셰이더 p 좌표(가로 가운데 0·화면비 반영, 아래 0 → 위 1) */
type Pointer = { x: number; y: number; hover: number; stir: number };

function createGlow(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl2", { antialias: false, premultipliedAlpha: false });
  if (!gl) return null;
  const compile = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  };
  const prog = gl.createProgram()!;
  gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, "aPos");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const u = (n: string) => gl.getUniformLocation(prog, n);
  const uRes = u("uRes"), uTime = u("uTime"), uIntensity = u("uIntensity"), uWob = u("uWob");
  const uMouse = u("uMouse"), uHover = u("uHover"), uStir = u("uStir");
  const uni = Object.fromEntries(KEYS.map((k) => [k, u(`u${k[0].toUpperCase()}${k.slice(1)}`)]));
  // 그래픽 가속 없이 CPU로 그리는 브라우저(하드웨어 가속 꺼짐·원격 데스크톱·오래된 그래픽 드라이버 등)면 저사양 2단계
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  const name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  if (/swiftshader|llvmpipe|softpipe|software|basic render/i.test(name)) heroStage.setLowPower(2);

  return {
    resize() {
      // 부드러운 그라데이션이라 해상도를 낮춰 그려도 티가 나지 않는다(성능)
      // 레티나에서도 CSS 크기의 40% 해상도로 그리고, 최대 약 60만 픽셀로 제한해 프레임이 밀리지 않게 한다.
      // 저사양 단계에서는 30%·35만 픽셀(1단계), 25%·20만 픽셀(2단계)로 더 낮춘다
      const low = heroStage.lowPower;
      const max = low >= 2 ? 200000 : low >= 1 ? 350000 : 600000;
      let scale = low >= 2 ? 0.25 : low >= 1 ? 0.3 : 0.4;
      const cw = canvas.clientWidth, chh = canvas.clientHeight;
      if (cw * chh * scale * scale > max) scale = Math.sqrt(max / (cw * chh));
      const w = Math.max(1, Math.round(cw * scale));
      const h = Math.max(1, Math.round(chh * scale));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
      gl.uniform2f(uRes, w, h);
    },
    draw(time: number, g: GlowParams, intensity: number, wob: number, m?: Pointer) {
      gl.uniform1f(uTime, time);
      gl.uniform2f(uMouse, m?.x ?? 0, m?.y ?? 0);
      gl.uniform1f(uHover, m?.hover ?? 0);
      gl.uniform1f(uStir, m?.stir ?? 0);
      gl.uniform1f(uIntensity, intensity);
      gl.uniform1f(uWob, wob);
      for (const k of KEYS) gl.uniform1f(uni[k], g[k]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}

/**
 * 카드 등장(고객 피드백 PDF·참고 영상 Loading.mp4): 모든 카드가 로딩 상자 크기로 가운데에 겹쳐 있다가
 * (맨 위 = 로딩 마지막 이미지 = 오른쪽 맨 끝 카드), 가장 바깥 카드부터 시간차를 두고 제자리·제 크기로 펼쳐진다.
 * 마지막 이미지가 먼저 오른쪽 끝으로 가며 나머지가 뒤따라 짝 펼쳐진다(덩어리째 움직이지 않음, 투명도 변화 없음).
 * 다 펼쳐지면 자동 이동 속도를 0에서 부드럽게 올린다. 셰이더(HeroTunnel)가 heroStage 값을 매 프레임 읽는다.
 */
function unfoldCards(stage: HTMLElement, tl: gsap.core.Timeline, at: number, outer: number, opts: SpreadOpts = {}) {
  // scale: 펼침 전체 길이 배율. centerWithAll: 가운데 카드가 마지막에 혼자 나오지 않고 처음부터 함께 출발해
  // 다른 카드가 다 펼쳐질 때까지 천천히(약 절반 빠르기) 나타난다(고객 피드백 12/15 — 인트로 5)
  const scale = opts.scale ?? 1;
  const dur = SPREAD_DURATION * scale;
  // 카드가 많으면(촘촘한 터널) 시간차를 나눠 전체 펼침 길이는 기존(바깥 4장)과 같게
  const gap = SPREAD_GAP * scale * Math.min(1, 4 / outer);
  const ease = spreadEase;
  tl.set(stage, { opacity: 1 }, at);
  const steps = { ...heroStage.unfold }; // GSAP이 배열 칸을 직접 바꾸도록 객체로 감싼다
  for (let step = 0; step <= outer; step++) {
    const together = opts.centerWithAll && step === 0;
    tl.fromTo(
      steps,
      { [step]: 0 },
      { [step]: 1, duration: together ? dur + outer * gap : dur, ease, onUpdate: () => (heroStage.unfold[step] = steps[step]) },
      together ? at : at + (outer - step) * gap,
    );
  }
  // 다 펼쳐지고 0.5초 뒤 카드가 움직이기 시작한다. 한 칸 이동 곡선은 출발이 아주 느려 처음 약 0.3초는
  // 움직임이 눈에 띄지 않으므로, 그만큼 앞당겨 시작한다(속도는 바로 1 — 곡선이 부드럽게 출발시킨다)
  tl.call(startSliding, [0], at + outer * gap + dur * 0.7 + SLIDE_DELAY - 0.3);
}

type SpreadOpts = { scale?: number; centerWithAll?: boolean };

/** 자동 이동 속도를 0 → 1로 올린다(짧은 가속 구간이 있어 출발이 튀지 않음) */
function startSliding(duration: number) {
  gsap.to(heroStage, { speed: 1, duration, ease: "sine.inOut" });
}

/**
 * 로딩 상자 자리 — 가운데 카드 자리(크기는 LOAD_FROM → LOAD_TO배로 줄여 가운데 기준).
 * 서버 HTML에 바로 들어가 첫 화면부터 주황 상자가 보인다. 이미지는 셰이더 텍스처와 같은 Image 객체를 캔버스에 그린다.
 */
const placement = (l: (typeof TUNNEL_LAYOUTS)[keyof typeof TUNNEL_LAYOUTS]) => {
  const [xL, xR, hL] = l.slots[0];
  const pct = (v: number) => `${(v * 100).toFixed(4)}%`;
  return { l: pct(xL / l.w), w: pct((xR - xL) / l.w), t: pct((l.h - hL) / 2 / l.h), h: pct(hL / l.h) };
};
const posterM = placement(TUNNEL_LAYOUTS.mobile);
const posterD = placement(TUNNEL_LAYOUTS.desktop);
const posterStyle = {
  "--pl-m": posterM.l, "--pw-m": posterM.w, "--pt-m": posterM.t, "--ph-m": posterM.h,
  "--pl-d": posterD.l, "--pw-d": posterD.w, "--pt-d": posterD.t, "--ph-d": posterD.h,
} as CSSProperties;

/**
 * skipOnNav: 사이트 안에서 페이지를 옮겨 왔으면(첫 화면이 아니면) 로딩 인트로 없이 바로 펼쳐진 상태로 시작(모션 시안 /1 ~ /8)
 * spreadTo: 펼침 때 양옆으로 날리는 카드 수(인트로 5 — 10, 화면 밖 카드는 날아가 사라짐) — 펼침 시간차·맨 위 이미지 계산용(Hero가 HeroTunnel과 같은 값을 넘긴다)
 * introStyle: 인트로 스타일 기본값(1 기존 · 2 Paper · 3 Wave · 4 Deal · 5 Flutter · 6 Scatter — introStyles.ts). 주소 ?intro=로 바꿀 수 있다.
 *   실제 Home(/)은 1(이 속성을 넘기지 않는다)
 */
export function HeroIntro({ children, skipOnNav = false, introStyle, spreadTo = 0 }: { children: ReactNode; skipOnNav?: boolean; introStyle?: IntroStyle; spreadTo?: number }) {
  const pathname = usePathname();
  // 서버 렌더·첫 진입은 true. skipOnNav면 사이트 안 이동일 때 건너뛴다
  const [intro] = useState(() => !played && !(skipOnNav && arrivedByNavigation(pathname)));
  const [phase, setPhase] = useState<"pending" | "done">(intro ? "pending" : "done");
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cardsRef = useRef<HTMLDivElement>(null);
  const loaderRef = useRef<HTMLDivElement>(null);
  const lenis = useLenis();

  useEffect(() => {
    const canvas = canvasRef.current;
    const cards = cardsRef.current;
    const loader = loaderRef.current;
    if (!canvas || !cards) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    heroStage.reset(intro && !reduced, intro && !reduced ? LOAD_TO : 1);
    const glow = createGlow(canvas);
    const g: GlowParams = { ...(reduced ? GLOW_STILL : GLOW_START) };
    const light = { v: reduced ? 1 : 0 };
    let cancelled = false;
    let raf = 0;
    let visible = true;
    let last = 0;
    let clock = 0;
    // 배경 첫 등장의 진행 시각 — 로딩 상자가 펼쳐지기 시작하는 순간(glowEnd, clock 기준)에 끝나도록 빠르기를 조절한다.
    // 첫 등장이 끝나면 배경이 가운데로 솟아오르며 빠르게 바뀌므로, 그 순간이 카드가 확 펼쳐지는 순간과 같다.
    // 로딩이 끝나기 전에는 최소 로딩 시간 기준으로 어림하고, 로딩이 늦어지면 끝 시각을 뒤로 민다.
    let glowT = 0;
    let glowRate = 1;
    // 화면에 보이는 가장 바깥 카드 번호(데스크톱 4, 모바일 3) — 펼침 시간차 계산
    const layout = pickLayout(window.matchMedia("(min-width: 1024px)").matches);
    const outer = Math.max(spreadTo, layout.slots.length - 2); // 펼침 때 더 날리는 카드까지(인트로 5)
    let glowEnd = intro && !reduced ? MIN_LOADING_MS / 1000 : GLOW_INTRO_END;
    let glowFixed = !(intro && !reduced);
    // 좌우 분리(sp)는 스프링으로 따라가게 해 젤리처럼 늦게 늘어나고, 합쳐질 때 버티다 쫀득하게 달라붙는다
    const jelly = { x: g.sp, v: 0 };
    const shown: GlowParams = { ...g };

    // 마우스 반응: 커서를 부드럽게 따라가는 위치(mouse)와 세기(hover) — 첫 등장이 끝난 뒤(following)에만 쓴다
    const mouse: Pointer = { x: 0, y: 0.3, hover: 0, stir: 0 };
    const aim = { x: 0, y: 0.3, on: false };
    // 첫 등장이 끝나면 반복 대신 커서 추종: 값마다 출렁이는 스프링(감쇠 작게)으로 목표를 따라간다
    const follow = Object.fromEntries(KEYS.map((k) => [k, { x: 0, v: 0 }])) as Record<keyof GlowParams, { x: number; v: number }>;
    const want: GlowParams = { ...FOLLOW_REST };
    let following = false;
    let followAt = 0; // 기본 자세로 넘어가기 시작한 시각(clock)
    // 저사양 감지: 펼침이 끝난 뒤(기본 자세로 넘어가고 1.5~3.5초) 화면 갱신 간격의 중앙값이 22ms를 넘으면
    // (초당 45장 미만) 저사양 1단계로 낮춘다. 한 번만 잰다
    let paceFrom = -1;
    let paceDone = false;
    let prevNow = 0;
    const gaps: number[] = [];
    const pace = (now: number) => {
      const gap = now - prevNow;
      prevNow = now;
      if (paceDone || !following) return;
      if (paceFrom < 0) paceFrom = now;
      const since = now - paceFrom;
      if (since < 1500) return;
      if (since < 3500) {
        if (gap < 200) gaps.push(gap); // 탭 전환·화면 밖 다녀온 틈은 뺀다
        return;
      }
      paceDone = true;
      if (gaps.length < 20) return;
      gaps.sort((a, b) => a - b);
      if (gaps[gaps.length >> 1] > 22) heroStage.setLowPower(1);
    };
    // 첫 등장 끝의 움직이던 속도를 그대로 이어받아 스프링이 출발한다(넘어가는 순간 멈칫하지 않음)
    const startFollow = () => {
      following = true;
      followAt = clock;
      const before = { ...g };
      glowAt(GLOW_INTRO_END - 0.02, before);
      glowAt(GLOW_INTRO_END, g);
      for (const k of KEYS) follow[k] = { x: g[k], v: ((g[k] - before[k]) / 0.02) * glowRate };
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const r = canvas.getBoundingClientRect();
      aim.x = ((e.clientX - r.left) / r.width - 0.5) * (r.width / r.height);
      aim.y = 1 - (e.clientY - r.top) / r.height;
      aim.on = e.clientY >= r.top && e.clientY <= r.bottom;
    };
    const onLeave = () => (aim.on = false);
    if (!reduced) {
      window.addEventListener("pointermove", onMove, { passive: true });
      document.documentElement.addEventListener("pointerleave", onLeave);
    }

    // 배경 시간: 첫 등장을 한 번(glowAt), 이후 반복 없이 커서를 따른다.
    // 화면 밖·탭 숨김 동안은 시간이 멈췄다가 돌아오면 이어서 흐른다.
    let needResize = true;
    let tall = 1; // 세로로 긴 화면에서 빛 높이를 줄이는 비율(화면비 ÷ 1.75, 70~100%) — 크기가 바뀔 때만 잰다
    let lastDraw = -Infinity;
    const frame = (now: number) => {
      raf = 0;
      if (reduced || !visible || document.hidden) {
        if (reduced) draw(0);
        return;
      }
      raf = requestAnimationFrame(frame);
      pace(now);
      if (now - lastDraw < (heroStage.lowPower ? LOW_FRAME_MS : FRAME_MS)) return; // 초당 60장(저사양 30장)까지만 그린다
      lastDraw = now;
      draw(Math.min(now - last, 100) / 1000);
      last = now;
    };
    const draw = (dt: number) => {
      clock += dt;
      if (!reduced) {
        light.v = Math.min(1, clock / 0.45); // 첫 화면에서만 0.45초에 걸쳐 켜진다
        if (!glowFixed) glowEnd = Math.max(glowEnd, clock + FILL_MAX); // 아직 로딩 중
        if (!following) {
          glowRate = (GLOW_INTRO_END - glowT) / Math.max(dt, glowEnd - clock + dt);
          glowT = Math.min(GLOW_INTRO_END, glowT + dt * glowRate);
          if (glowT < GLOW_INTRO_END) glowAt(glowT, g);
          else startFollow();
        }
      }
      // 감쇠를 크게 둬 한 번만 부드럽게 지나치고 되돌아 출렁이지 않는다(떨림 없음)
      const w = 2 * Math.PI * 0.6;
      for (let left = dt; left > 0; left -= 1 / 240) {
        const h = Math.min(left, 1 / 240);
        jelly.v += (w * w * (g.sp - jelly.x) - 2 * 0.7 * w * jelly.v) * h;
        jelly.x += jelly.v * h;
      }
      if (following) {
        // 위치는 0.25초, 세기는 0.8초에 걸쳐 따라가 커서가 튀어도 번짐이 끊기지 않는다
        const px = mouse.x, py = mouse.y;
        const f = 1 - Math.exp(-dt / 0.25);
        mouse.x += (aim.x - mouse.x) * f;
        mouse.y += (aim.y - mouse.y) * f;
        mouse.hover += ((aim.on ? 1 : 0) - mouse.hover) * (1 - Math.exp(-dt / 0.8));
        const speed = dt > 0 ? Math.hypot(mouse.x - px, mouse.y - py) / dt : 0;
        mouse.stir += (Math.min(1, speed / 1.5) - mouse.stir) * (1 - Math.exp(-dt / 0.4));

        // 커서 목표 자세: 기본 자세에서 커서 위치·빠르기만큼 크게 벗어난다(커서가 없으면 기본 자세)
        // 커서가 없어도 빛이 멈춰 있지 않게, 느린 물결로 좌우로 흔들리고 기둥이 솟았다 내려앉는다(움직임이 잘 보이게)
        // 카드가 펼쳐지는 순간(고객 피드백 11/24): 먼저 가운데가 볼록 솟아오르는 자세(GLOW_RISE)를 따라 위로 솟고,
        // RISE_HOLD 뒤부터 RISE_BLEND에 걸쳐 기본 자세로 번져 간다 — 옆으로 미끄러지지 않게 넘어가는 중간에 솟은 빛이
        // 양옆으로 넓게 퍼졌다가 모인다. 그동안 물결·커서 반응은 그만큼 줄여 가운데 솟음을 흐트러뜨리지 않는다
        const u = Math.min(1, Math.max(0, (clock - followAt - RISE_HOLD) / RISE_BLEND));
        const free = u * u * (3 - 2 * u);
        const spreadOut = 4 * u * (1 - u);
        for (const k of KEYS) want[k] = GLOW_RISE[k] + (FOLLOW_REST[k] - GLOW_RISE[k]) * free;
        want.cx += 0.3 * spreadOut;
        want.dx += 0.4 * spreadOut;
        want.ch -= 0.15 * spreadOut;
        want.ox += free * 0.18 * Math.sin(clock * 0.31);
        want.ch += free * 0.3 * Math.sin(clock * 0.23 + 1.3);
        want.cx += free * 0.08 * Math.sin(clock * 0.37 + 2.1);
        want.sp += free * 0.12 * (1 + Math.sin(clock * 0.19 + 0.4));
        // 세로로 긴 화면(모바일)은 빛 높이가 화면 높이 기준이라 오렌지가 화면 아래 1/3을 덮었다 — 화면비만큼(최소 70%) 낮춘다
        // (고객 피드백 12/9: 검정이 메인, 오렌지는 포인트)
        want.dy *= 1 - free * (1 - tall);
        want.ch *= 1 - free * (1 - tall);
        if (mouse.hover > 0.01) {
          const on = mouse.hover * free;
          const e = Math.min(1, Math.max(0, mouse.y)); // 화면 아래 0 → 위 1
          const fast = mouse.stir;
          // 빛을 커서 쪽으로 옮기고 모양만 출렁이게 하고, 밝기·크기는 조금만 키운다(커서를 움직여도 검정 면적이 남게 — 고객 피드백 11/18)
          want.ox += on * Math.max(-0.6, Math.min(0.6, mouse.x * 0.55));
          want.ch += on * (0.4 * e - 0.2);
          want.cx += on * (0.08 * e + 0.08 * fast);
          want.dy += on * (0.08 * e - 0.06);
          want.dx += on * (0.1 * fast);
          want.bright += on * 0.04 * fast;
          want.warp += on * 0.14 * fast;
          want.sp += on * 0.35 * fast; // 빠르게 휘저으면 빛이 좌우로 찢어지듯 늘어났다 다시 붙는다
        }
        // 카드가 펼쳐질 때 함께 기본 자세로 넘어가는 처음 2.5초는 20% 느리게(고객 피드백 11/18), 그 뒤 커서 따라가기는 원래 빠르기
        const fw = 2 * Math.PI * (clock - followAt < 2.5 ? 0.75 : 0.9);
        for (const k of KEYS) {
          const st = follow[k];
          for (let left = dt; left > 0; left -= 1 / 240) {
            const h = Math.min(left, 1 / 240);
            st.v += (fw * fw * (want[k] - st.x) - 2 * 0.32 * fw * st.v) * h; // 감쇠 0.32: 두세 번 출렁이며 멈춤
            st.x += st.v * h;
          }
          g[k] = st.x;
        }
        g.dx = Math.max(0.1, g.dx);
        g.dy = Math.max(0.1, g.dy);
        g.cx = Math.max(0.02, g.cx);
        g.ch = Math.max(0.05, g.ch);
        g.sp = Math.max(0, g.sp);
      }
      Object.assign(shown, g);
      // 스프링이 뒤처지는 만큼을 1.5배로 키워 늘어남이 보이게 하고, 0 근처는 꺾이지 않게 부드럽게 바닥에 닿는다
      const sp = g.sp + (jelly.x - g.sp) * 1.5;
      shown.sp = reduced ? g.sp : sp > 0.04 ? sp : 0.04 * Math.exp((sp - 0.04) / 0.04);
      if (needResize) {
        needResize = false;
        glow?.resize();
      }
      glow?.draw(clock, shown, light.v, reduced ? 0 : jelly.v, following ? mouse : undefined);
    };
    const kick = () => {
      if (!raf && visible && !document.hidden) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
    };
    kick();

    // 화면 밖이거나 탭이 숨으면 그리기를 멈춘다. 히어로는 화면에 고정되어 있어
    // 히어로 + About 커튼 범위([data-hero-zone])를 지나면 덮인 것으로 본다
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) kick();
    });
    io.observe(document.querySelector("[data-hero-zone]") ?? canvas);
    const onVis = () => !document.hidden && kick();
    document.addEventListener("visibilitychange", onVis);
    // 크기가 바뀔 때만 캔버스 해상도를 다시 잡는다(매 프레임 레이아웃을 읽지 않음)
    const ro = new ResizeObserver(([e]) => {
      tall = Math.min(1, Math.max(0.7, e.contentRect.width / Math.max(1, e.contentRect.height) / 1.75));
      needResize = true;
      kick();
    });
    ro.observe(canvas);
    const onLowPower = () => {
      needResize = true;
      if (reduced) kick();
    };
    heroStage.lowPowerListeners.add(onLowPower);

    let tl: gsap.core.Timeline | undefined;
    if (!intro && !reduced) startSliding(1.2); // 다른 페이지에서 돌아오면 펼침 없이 바로 흐른다
    // 모션 시안: 인트로 스타일(주소 ?intro=가 있으면 그 값). 실제 Home은 introStyle 없음 → 1(기존)
    const style = introStyle ? readIntroStyle(introStyle) : 1;
    // 종이 효과(카드 셰이더가 읽는다) — 이 히어로가 사라지면 끈다
    const paperOff = applyIntroStyle(style);
    let lookCleanup = () => {};

    let loadRaf = 0;
    let stopLoader = () => cancelAnimationFrame(loadRaf);
    if (intro && loader) {
      if ("scrollRestoration" in history) history.scrollRestoration = "manual";
      window.scrollTo(0, 0);
      const header = document.querySelector("header");
      const box = loader.querySelector<HTMLElement>("[data-loader-box]")!;
      const paper = loader.querySelector("canvas")!;
      const ctx = paper.getContext("2d")!;
      const look = introLoading(style, { loader, box, paper, root: loader.parentElement! }, LOAD_FROM, LOAD_TO);
      lookCleanup = look.cleanup;
      const frames = heroFrames();
      const orange = getComputedStyle(document.documentElement).getPropertyValue("--color-brand").trim();
      // 컷 순서: 맨 위에 겹칠 카드 이미지(top)의 다음 장부터 나머지 14장을 차례로 돌고(컷이 더 많으면 처음부터 반복),
      // 펼치기 직전 한 박자는 top이다(셰이더 카드가 이어받음)
      const top = stackTopImage(layout, spreadTo);
      const pool = Array.from({ length: frames.length - 1 }, (_, i) => (top + 1 + i) % frames.length);
      // 이미지와 주황 상자를 캔버스 한 장에 그린다 — 레이어를 겹쳐 합성하면 상자 가장자리에 검은 선이 비쳤다.
      // 주황 상자는 lighten 합성(이미지의 밝은 부분만 비침)이고 진행률만큼 왼쪽부터 걷힌다.
      // 끊김 줄이기: 상자 크기는 처음·창 크기 바뀔 때만 잰다(매 프레임 재면 레이아웃을 다시 계산한다).
      // 이미지는 상자 크기로 줄인 비트맵을 미리 만들어(메인 스레드 밖) 매 프레임 작은 그림만 그린다.
      const size = () => {
        const w = Math.round(box.offsetWidth * devicePixelRatio), h = Math.round(box.offsetHeight * devicePixelRatio);
        if (paper.width !== w || paper.height !== h) Object.assign(paper, { width: w, height: h });
      };
      size();
      window.addEventListener("resize", size);
      stopLoader = () => {
        cancelAnimationFrame(loadRaf);
        window.removeEventListener("resize", size);
      };
      const small: (ImageBitmap | undefined)[] = [];
      frames.forEach((f, i) =>
        Promise.all([f.blob, f.ready]).then(([blob, bitmap]) => {
          if (!blob || !bitmap || cancelled) return;
          const k = Math.max(paper.width / bitmap.width, paper.height / bitmap.height); // object-cover
          createImageBitmap(blob, { resizeWidth: Math.ceil(bitmap.width * k), resizeHeight: Math.ceil(bitmap.height * k), resizeQuality: "high" })
            .then((b) => (small[i] = b))
            .catch(() => undefined);
        }),
      );
      let shown = -1; // 마지막으로 그린 이미지 — 다음 장이 아직 준비 전이면 그대로 둔다
      const paint = (i: number, p: number) => {
        const { width: w, height: h } = paper;
        if (small[i] ?? frames[i].bitmap) shown = i;
        ctx.globalCompositeOperation = "source-over";
        ctx.clearRect(0, 0, w, h);
        const img = shown < 0 ? undefined : (small[shown] ?? frames[shown].bitmap);
        if (img) {
          const k = Math.max(w / img.width, h / img.height); // object-cover
          const iw = img.width * k, ih = img.height * k;
          ctx.drawImage(img, (w - iw) / 2, (h - ih) / 2, iw, ih);
        }
        if (look.orange) {
          ctx.globalCompositeOperation = "lighten";
          ctx.fillStyle = orange;
          const x = Math.round(w * p);
          ctx.fillRect(x, 0, w - x, h);
        }
        look.draw(img, p);
        box.style.background = "none"; // 첫 화면(자바스크립트 전)에만 쓰는 주황 바탕
      };

      const jobs: Promise<unknown>[] = [document.fonts.ready, heroStage.ready, ...frames.map((f) => f.ready)];
      let loaded = 0;
      jobs.forEach((j) =>
        j.then(() => {
          if (!cancelled) loaded += 1;
        }),
      );
      // 진행률 = 받은 비율과 최소 시간 중 느린 쪽 → 주황 상자가 왼쪽부터 걷히고, 상자는 서서히 커진다.
      // 상자 커지기는 브라우저 합성 스레드의 애니메이션(grow)이 맡아, 첫 1초에 라이브러리를 읽느라 메인 스레드가
      // 잠깐 바빠도 끊기지 않는다. 주황 상자도 같은 시계(grow 시간)를 따라 걷힌다. 받는 게 늦으면 grow를 잠시 멈춘다.
      const grow = reduced
        ? undefined
        : box.animate(look.grow.keyframes, { duration: MIN_LOADING_MS, easing: look.grow.easing, fill: "forwards" });
      const start = performance.now();
      let prev = start;
      let loadP = 0; // 받은 비율(부드럽게 따라감)
      let progress = 0;
      // 다 받은 시각·펼치는 시각(로딩 시계 ms, start 기준). 펼치는 순간은 사진이 바뀌는 박자 위에 두고,
      // 마지막 이미지(top)는 그 한 박자 앞에서 나와 다른 사진과 똑같은 간격을 채운 뒤 펼친다(엇박 없음, 고객 피드백 11/24)
      let doneT = -1;
      let spreadT = Infinity;
      let spreadK = Infinity; // 펼치는 박자 경계 번호(spreadT = cutEdge(spreadK))
      let from = 0; // 다 받았을 때의 진행률
      let spreading = false;
      let lastCut = -1;
      // 막대가 다 차는 박자에 같은 자리·크기의 셰이더 카드가 이어받아 바로 펼쳐진다.
      // 같은 프레임에 막대 그리기가 먼저 멈춰도 다 찬 마지막 장면이 남도록 한 번 그려 두고 멈춘다
      const spread = () => {
        if (spreading) return;
        spreading = true;
        paint(top, 1);
        stopLoader();
        glowEnd = Math.min(glowEnd, clock); // 배경도 이 순간 기본 자세로 넘어간다
        tl = gsap.timeline({
          onComplete: () => {
            played = true;
            setPhase("done");
            warmCache(); // 아래쪽 쇼릴 포스터를 한가할 때 미리 받아 둔다
          },
        });
        if (reduced) {
          tl.set(loader, { autoAlpha: 0 }, 0.05);
          tl.set(cards, { opacity: 1 }, 0);
          look.cleanup();
        } else {
          const t = tl;
          look.spread(t, (at) => unfoldCards(cards, t, at, outer, look.spreadOpts));
        }
        tl.fromTo(header, { opacity: 0 }, { opacity: 1, duration: 0.8, ease: "none" }, reduced ? 0.3 : look.headerAt);
      };
      const tick = (now: number) => {
        loadRaf = requestAnimationFrame(tick);
        const t = Math.max(0, now - start);
        if (doneT >= 0) {
          // 남은 만큼을 같은 빠르기로 펼치는 박자에 맞춰 끝까지(끝에서 느려지면 다 찬 채 멈춘 것처럼 보인다)
          progress = Math.min(1, from + ((1 - from) * (t - doneT)) / (spreadT - doneT));
        } else {
          loadP += (loaded / jobs.length - loadP) * (1 - Math.exp(-(now - prev) / 150)); // 0.15초 시간 상수
          const timeP = Math.min(1, Number(grow?.currentTime ?? 0) / MIN_LOADING_MS);
          // 받는 게 시간보다 늦으면 상자도 기다리고, 따라잡으면 이어서 커진다
          if (grow && loadP < timeP - 0.02 && grow.playState === "running") grow.pause();
          else if (grow && loadP > timeP && grow.playState === "paused") grow.play();
          progress = Math.min(loadP, timeP);
        }
        prev = now;
        if (t >= spreadT) return spread();
        const k = cutAt(t);
        if (k !== lastCut) {
          lastCut = k;
          look.onCut(k);
        }
        look.onProgress(progress);
        paint(k >= spreadK - 1 ? top : pool[k % pool.length], progress);
      };
      if (!reduced) loadRaf = requestAnimationFrame(tick);

      Promise.race([Promise.all(jobs), new Promise((r) => setTimeout(r, MAX_LOADING_MS))]).then(() => {
        if (cancelled) return;
        if (reduced) return spread();
        const t = Math.max(0, performance.now() - start);
        doneT = t;
        from = progress;
        // 펼치는 박자 = 최소 로딩 시간(마지막 박자 경계)이 지나고, 늦게 받았으면 남은 막대가 평소 빠르기로 찬 뒤,
        // 마지막 이미지가 한 박자를 온전히 채울 수 있는(지금 박자 다음부터 시작하는) 첫 박자 경계.
        // 보통은 최소 로딩 시간이 끝나는 박자 그대로다
        const ready = Math.max(MIN_LOADING_MS, t + Math.min(FILL_MAX * 1000, (1 - from) * MIN_LOADING_MS));
        spreadK = Math.max(cutAt(ready - 1e-6) + 1, cutAt(Math.max(0, t - 1e-6)) + 2);
        spreadT = cutEdge(spreadK);
        // 상자 커지기도 펼치는 박자에 끝까지
        if (grow) {
          const left = MIN_LOADING_MS - Number(grow.currentTime ?? 0);
          if (grow.playState === "paused") grow.play();
          if (left > 0) grow.updatePlaybackRate(left / (spreadT - t));
        }
        glowEnd = clock + (spreadT - t) / 1000;
        glowFixed = true;
      });
    }

    return () => {
      cancelled = true;
      tl?.kill();
      stopLoader();
      lookCleanup();
      paperOff();
      gsap.killTweensOf(heroStage);
      if (raf) cancelAnimationFrame(raf);
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      ro.disconnect();
      heroStage.lowPowerListeners.delete(onLowPower);
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, [intro, introStyle, spreadTo]);

  // 로딩 중에는 스크롤을 잠근다
  useEffect(() => {
    if (!lenis) return;
    if (phase === "done") lenis.start();
    else lenis.stop();
  }, [lenis, phase]);

  return (
    // 로딩·펼침이 끝난 뒤부터 커서 옆에 "Drag ↔" 알약(카드를 옆으로 끌어 넘길 수 있다는 안내, 고객 피드백 11/20)
    <div data-hero-intro={phase} data-cursor={phase === "done" ? "drag" : undefined} className="absolute inset-0">
      <canvas ref={canvasRef} aria-hidden className="absolute inset-0 size-full bg-black" />
      <div
        ref={cardsRef}
        className="absolute inset-x-0 top-1/2 -translate-y-1/2"
        style={intro ? { opacity: 0 } : undefined}
      >
        {children}
      </div>
      {intro && phase === "pending" && (
        <div ref={loaderRef} aria-hidden className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2" style={posterStyle}>
          <div className="relative aspect-hero-m lg:aspect-hero">
            <div
              data-loader-box
              className="absolute top-(--pt-m) left-(--pl-m) h-(--ph-m) w-(--pw-m) bg-brand lg:top-(--pt-d) lg:left-(--pl-d) lg:h-(--ph-d) lg:w-(--pw-d)"
              style={{ transform: `scale(${LOAD_FROM})` }}
            >
              <canvas className="block size-full" />
            </div>
          </div>
        </div>
      )}
      {phase === "pending" && <span role="status" className="sr-only">페이지를 불러오는 중입니다</span>}
    </div>
  );
}
