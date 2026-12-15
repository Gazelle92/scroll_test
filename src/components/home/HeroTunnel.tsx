"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Component, useEffect, useMemo, useState, type ReactNode } from "react";
import { abs, clamp, exp, float, max, min, mix, PI, sin, sRGBTransferOETF, texture, uniform, uv, varying, vec2, vec3, vec4 } from "three/tsl";
import { Mesh, MeshBasicNodeMaterial, PlaneGeometry, SRGBColorSpace, Texture, Vector2, Vector4, WebGPURenderer, type Node, type UniformNode } from "three/webgpu";
import { clockAt, CYCLE, heroFrames, heroStage, LOW_FRAME_MS, quadAt, slotAt, START_CLOCK, TUNNEL_LAYOUTS, type Quad, type TunnelLayout } from "./tunnelStage";

/**
 * 히어로 터널 카드 — Three.js(React Three Fiber) + TSL 셰이더.
 * WebGPU를 먼저 쓰고, 지원하지 않는 브라우저는 같은 셰이더를 WebGL2로 자동 대체한다.
 * 카드마다 원근 사다리꼴(자리) 위에 실제 16:9 이미지를 원근 보정해 그리고,
 * 한 칸씩 다음 자리로 직선 이동했다 잠깐 머물기를 끝없이 반복한다(15장 풀 순환, 화면 안 중복 없음).
 * 앞 카드가 덮는 변 가까이에 접촉 그림자를 드리워 카드가 한 장씩 겹쳐 놓인 느낌을 살린다(테두리 선은 없음).
 * 움직이는 동안 바깥(빠른) 카드일수록 빛이 살짝 번지듯 색이 갈라진다.
 */

type Card = ReturnType<typeof makeCard>;

function makeCard(art: UniformNode<"vec2", Vector2>, pxScale: UniformNode<"float", number>, span: UniformNode<"float", number>, time: UniformNode<"float", number>, first: Texture) {
  const box = uniform(new Vector4(0, 0, 1, 1)); // 그릴 영역(가장자리 여유 포함) — 아트보드 좌표
  const quad = uniform(new Vector4(0, 1, 1, 1)); // xL, xR, hL, hR
  const shift = uniform(0); // 색 갈라짐(텍스처 u 단위)
  // 겹친 앞 카드가 이 카드에 드리우는 접촉 그림자: 왼쪽·오른쪽 앞 카드의 변 x, 각 세기
  const shade = uniform(new Vector4(-1e4, 1e4, 0, 0));

  // 종이 효과(heroStage.paper): bend = 꼭짓점이 뒤처지는 거리(아트보드 px — 가운데를 잡고 끄는 종이처럼
  // 가운데가 먼저 가고 위아래 꼭짓점이 뒤따라온다, 고객 피드백 12/15),
  // lift = 세로 물결 높이(px, 카드 가로를 따라 흐르는 물결), phase = 카드마다 물결 시작점
  const bend = uniform(0);
  const lift = uniform(0);
  const phase = uniform(0);

  // 정점: 단위 사각형을 아트보드 영역에 펴고 화면 좌표로 바로 보낸다(카메라 행렬 불필요).
  // pos(조각 셰이더가 텍스처 좌표·가장자리를 계산하는 자리)는 휘기 전 자리 그대로 두고, 그리는 자리만 휜다 —
  // 그래서 그림이 종이처럼 함께 휜다
  const gu = uv().x;
  const gv = uv().y.oneMinus();
  const p = mix(box.xy, box.zw, vec2(gu, gv));
  const pos = varying(p);
  const su = gu.mul(2).sub(1); // -1(왼쪽) ~ 1(오른쪽)
  const sv = gv.mul(2).sub(1); // -1(위) ~ 1(아래)
  // 가운데 줄은 그대로, 위아래로 갈수록(제곱) 움직임 반대쪽으로 뒤처진다 → 꼭짓점이 가장 늦게 따라옴.
  // 뒤처지는 만큼 꼭짓점이 세로로 살짝 안쪽으로 말린다(종이가 공기 저항에 오므라드는 느낌)
  const dx = bend.mul(sv.mul(sv));
  const curl = abs(bend).mul(0.06).mul(sv).mul(su.mul(su)).negate();
  const dy = lift.mul(sin(gu.mul(PI.mul(2.2)).add(time.mul(2.6)).add(phase))).mul(sin(gu.mul(PI))).add(curl);
  const vertexNode = vec4(p.add(vec2(dx, dy)).div(art).mul(vec2(2, -2)).add(vec2(-1, 1)), 0, 1);

  // 조각: 사다리꼴 안 위치 → 원근 보정 텍스처 좌표
  const cy = art.y.mul(0.5);
  const t = pos.x.sub(quad.x).div(quad.y.sub(quad.x));
  const h = mix(quad.z, quad.w, t);
  const v = pos.y.sub(cy).div(h).add(0.5);
  const u = t.mul(quad.w).div(max(h, 0.0001)); // 가까운(높은) 변 쪽이 화면에서 더 넓게
  const at = (du: Node<"float">) => vec2(clamp(u.add(du), 0, 1), v); // 텍스처는 뒤집지 않고 올린다(위 = 0)
  // 또렷하게(사용자 지시 12/14 "카드 이미지가 다 흐림"): 1600px 원본을 화면에 훨씬 작게(가운데 카드 640px) 그리면
  // 그래픽 카드가 축소본(밉맵) 두 단계를 섞는데, 기본값은 400px짜리 축소본이 30% 넘게 섞여 뿌옇다.
  // 한 단계 더 큰 축소본을 고르도록 -1 치우침(bias)을 준다 — 1600·800px 판을 써서 원본에 가깝게 또렷하다
  const SHARP = float(-1);
  const taps = [texture(first, at(shift), null, SHARP), texture(first, at(float(0)), null, SHARP), texture(first, at(shift.negate()), null, SHARP)];
  const rgb = vec3(taps[0].r, taps[1].g, taps[2].b);

  // 가장자리 부드럽게
  const edge = max(max(quad.x.sub(pos.x), pos.x.sub(quad.y)), pos.y.sub(cy).abs().sub(h.mul(0.5)));
  // 변 바깥으로 1px 안에서만 흐려져, 맞닿은 두 카드 사이에 배경이 비치는 실선이 생기지 않는다
  const cover = clamp(float(1).sub(edge.mul(pxScale)), 0, 1);
  // 안쪽(먼) 변이 아주 살짝 어둡게 — 터널 깊이감
  const lit = float(1).sub(h.div(max(quad.z, quad.w)).oneMinus().mul(0.6));
  // 앞 카드가 덮는 변 가까이 어둡게 — 카드가 한 장씩 겹쳐 놓인 느낌(앞뒤가 붙어 한 덩어리로 보이지 않게)
  const cast = shade.z.mul(exp(max(pos.x.sub(shade.x), 0).div(span).negate())).add(shade.w.mul(exp(max(shade.y.sub(pos.x), 0).div(span).negate())));
  const face = rgb.mul(lit).mul(float(1).sub(min(cast, 0.65)));

  const material = new MeshBasicNodeMaterial({ transparent: true, depthTest: false, depthWrite: false });
  material.vertexNode = vertexNode;
  // 화면용 sRGB 변환을 셰이더에서 바로 한다 — 렌더러가 중간 버퍼에 그린 뒤 화면에 한 번 더 옮기는 과정(전체 화면 한 번)을 없앤다
  material.colorNode = vec4(sRGBTransferOETF(face) as Node<"vec3">, cover);

  // 휘려면 면이 잘게 나뉘어 있어야 한다(가로 24 × 세로 12칸)
  const mesh = new Mesh(new PlaneGeometry(1, 1, 24, 12), material);
  mesh.frustumCulled = false;
  return { mesh, box, quad, shift, shade, taps, bend, lift, phase, image: -1, depth: 0, s: 0, prevX: NaN, bx: 0, bv: 0 };
}

/** 카드 묶음과 매 프레임 갱신 — React 바깥의 일반 객체로 두어 프레임마다 값을 바꾼다 */
function createTunnel(layout: TunnelLayout, textures: Texture[]) {
  const n = layout.slots.length - 1; // 바깥(화면 밖) 자리 번호
  const count = 2 * n; // 화면 안 카드 + 들어오고 나가는 1장
  const [cxL, cxR, ch] = layout.slots[0];
  const cy = layout.h / 2;
  const art = uniform(new Vector2(layout.w, layout.h));
  const pxScale = uniform(1);
  const span = uniform((14 * layout.slots[0][2]) / 180); // 그림자 번짐 폭 — 가운데 카드 높이에 비례(모바일은 좁게)
  const time = uniform(0);
  const cards: Card[] = Array.from({ length: count }, () => makeCard(art, pxScale, span, time, textures[0]));
  cards.forEach((card, j) => (card.phase.value = j * 1.7));
  const q: Quad = [0, 0, 0, 0], q2: Quad = [0, 0, 0, 0], c: Quad = [0, 0, 0, 0], fold: Quad = [0, 0, 0, 0];
  const order = cards.slice(); // 그리는 순서(가운데에서 먼 카드가 위)
  const byDepth = (a: Card, b: Card) => a.depth - b.depth;
  const byPlace = (a: Card, b: Card) => a.s - b.s;
  const row = cards.slice(); // 왼쪽 → 오른쪽 순서
  const smooth = (x: number) => {
    const v = Math.min(1, Math.max(0, x));
    return v * v * (3 - 2 * v);
  };
  let clock = START_CLOCK; // 자동 이동 시간(한 칸 = 1) — 처음 머묾 없이 바로 이동
  let pos = 0; // 지금 자리 위치(자리 단위)
  let resync = false;

  return {
    cards,
    update(delta: number, widthPx: number) {
      const dt = Math.min(delta, 0.1);
      const drag = heroStage.drag;
      const before = pos;
      if (drag.held) {
        pos += drag.pending;
        drag.pending = 0;
        drag.auto = 0;
        resync = true;
      } else if (Math.abs(drag.velocity) > 0.03) {
        pos += drag.velocity * dt;
        drag.velocity *= Math.exp(-dt / 0.5); // 놓은 속도에서 약 0.5초에 걸쳐 잦아든다(튕김·자리 맞춤 없음)
        resync = true;
      } else {
        drag.velocity = 0;
        // 끌기가 끝난 자리부터 자동 이동을 이어 간다(속도를 0에서 부드럽게 올림)
        if (resync) {
          clock = clockAt(pos);
          resync = false;
        }
        drag.auto = Math.min(1, drag.auto + dt / 1.4);
        clock += (dt * heroStage.speed * smooth(drag.auto)) / CYCLE;
        pos = slotAt(clock);
      }
      const flow = dt > 0 ? Math.abs(pos - before) / dt : 0; // 지금 흐르는 빠르기(자리/초)
      pxScale.value = widthPx / layout.w;
      time.value += dt;
      const paper = heroStage.paper;

      // 펼치기 전 겹친 자리: 가운데 카드를 collapse배로 줄인 크기(로딩 상자와 같은 자리·크기)
      const k = heroStage.collapse;
      const mid = (cxL + cxR) / 2;
      fold[0] = mid - ((cxR - cxL) / 2) * k;
      fold[1] = mid + ((cxR - cxL) / 2) * k;
      fold[2] = fold[3] = ch * k;
      const ov = layout.overlap;

      cards.forEach((card, j) => {
        const raw = j + pos;
        const wrap = Math.floor((raw + n) / count);
        const s = raw - wrap * count; // [-n, n)
        const id = j - wrap * count; // 왼쪽으로 갈수록 작은 번호 → 들어오는 카드마다 다음 이미지
        const img = ((id % textures.length) + textures.length) % textures.length;
        if (img !== card.image) {
          card.image = img;
          for (const tap of card.taps) tap.value = textures[img];
        }

        quadAt(layout, s, q);
        // 가운데 ↔ 옆 자리를 오가는 두 카드는 한가운데(±0.5)에서 앞뒤가 바뀐다 — 그 순간 겹친 띠를 1px로 줄여
        // 앞뒤가 바뀌어도 그림이 튀지 않게, 각자 바깥으로 살짝 비켜 간다
        const a = Math.abs(s);
        if (a < 1 && ov > 1) {
          const gate = 1 - smooth((Math.abs(a - 0.5) - 0.02) / 0.25);
          const dx = (Math.sign(s) * (ov - 1) * gate) / 2;
          q[0] += dx;
          q[1] += dx;
        }
        // 펼침: 겹친 자리·크기 → 제 자리
        const step = Math.round(a);
        const e = step >= n ? 1 : heroStage.unfold[step];
        for (let m = 0; m < 4; m++) c[m] = fold[m] + (q[m] - fold[m]) * e;
        const [xL, xR, hL, hR] = c;
        card.quad.value.set(xL, xR, hL, hR);

        const hm = Math.max(hL, hR);
        const pad = 4; // 가장자리 흐림(1px)이 잘리지 않을 만큼만
        card.box.value.set(Math.min(xL, xR) - pad, cy - hm / 2 - pad, Math.max(xL, xR) + pad, cy + hm / 2 + pad);

        // 화면 속도(아트보드 px/초)에 비례한 색 갈라짐 — 최대 약 2px
        quadAt(layout, s + 0.01, q2);
        const vel = Math.abs(q2[0] - q[0]) * 100 * flow;
        card.shift.value = Math.min(2, vel * 0.012) / Math.max(1, xR - xL);
        // 종이 효과: 카드 가운데 x가 움직인 빠르기(아트보드 px/초)만큼 반대로 살짝 휘게 한다. 단단한 종이처럼
        // 뻣뻣한 용수철로 따라가 거의 넘치지 않고 바로 펴진다(고객 피드백 12/15 "너무 흐물흐물 — 살짝씩 밴딩된 느낌").
        // 멈춰 있어도 카드는 아주 살짝 휘어 있다(바깥쪽으로 — 꼭짓점이 가운데 쪽으로 약간 물러남). 펼침·자동 흐름·끌기 모두 같은 규칙
        const cxNow = (xL + xR) / 2;
        const moved = Number.isNaN(card.prevX) ? 0 : cxNow - card.prevX;
        const vx = dt > 0 && Math.abs(moved) < layout.w * 0.3 ? moved / dt : 0; // 끝에서 반대편으로 넘어가는 순간은 무시
        card.prevX = cxNow;
        if (paper && dt > 0) {
          const limit = hm * 0.06;
          const rest = -Math.sign(s) * hm * 0.012 * e; // 멈춰 있을 때의 살짝 휜 자세(펼친 만큼)
          const target = rest + Math.max(-limit, Math.min(limit, -vx * 0.02));
          for (let t = 0; t < dt; t += 1 / 120) {
            const h2 = Math.min(1 / 120, dt - t);
            card.bv += (420 * (target - card.bx) - 36 * card.bv) * h2;
            card.bx += card.bv * h2;
          }
        } else {
          card.bx = card.bv = 0;
        }
        card.bend.value = card.bx;
        card.lift.value = paper === 2 ? hm * 0.006 + Math.abs(card.bx) * 0.175 : 0; // Wave 물결 높이(12/15 절반으로 줄임)
        card.s = s;
        card.depth = a + (s > 0 ? 1e-4 : 0); // 같은 깊이면 오른쪽 카드가 위(겹쳐 있을 때 맨 위 = 로딩 마지막 이미지, stackTopImage)
      });

      // 접촉 그림자: 왼쪽·오른쪽 이웃이 이 카드보다 앞이면 그 이웃의 맞닿은 변에서 이 카드 쪽으로 어둡게
      row.sort(byPlace);
      row.forEach((card, i) => {
        const l = row[i - 1], r = row[i + 1];
        const fade = (o?: Card) => (o ? 0.44 * smooth((o.depth - card.depth) / 0.4) : 0);
        card.shade.value.set(l ? l.quad.value.y : -1e4, r ? r.quad.value.x : 1e4, fade(l), fade(r));
      });
      // 바깥 카드가 앞(위)에 오게 그린다
      order.sort(byDepth);
      for (let i = 0; i < count; i++) order[i].mesh.renderOrder = i;
    },
    dispose() {
      cards.forEach((card) => {
        card.mesh.geometry.dispose();
        (card.mesh.material as MeshBasicNodeMaterial).dispose();
      });
    },
  };
}

function Tunnel({ layout, textures, active, low }: { layout: TunnelLayout; textures: Texture[]; active: boolean; low: boolean }) {
  const size = useThree((s) => s.size);
  const dpr = useThree((s) => s.viewport.dpr);
  const invalidate = useThree((s) => s.invalidate);
  const advance = useThree((s) => s.advance);
  const tunnel = useMemo(() => createTunnel(layout, textures), [layout, textures]);
  useEffect(() => () => tunnel.dispose(), [tunnel]);

  // 미리 디코딩된 이미지를 준비되는 대로 한 프레임에 한 장씩 GPU에 올린다 — 여러 장을 한 프레임에 올리면
  // 그 프레임이 길어져 로딩 화면이 끊긴다. 화면에 아직 안 나온 카드 이미지도 미리 올려 두어, 돌다가 처음 나올 때도 끊기지 않는다.
  // 프레임이 멈춘 상태(동작 줄이기)에서도 올린 뒤 다시 그린다.
  const gl = useThree((s) => s.gl) as unknown as WebGPURenderer;
  useEffect(() => {
    let cancelled = false, raf = 0;
    const queue: number[] = [];
    const pump = () => {
      raf = 0;
      const i = queue.shift();
      if (i === undefined || cancelled) return;
      const bitmap = heroFrames()[i].bitmap;
      if (bitmap && textures[i].image !== bitmap) {
        textures[i].image = bitmap;
        textures[i].needsUpdate = true;
        gl.initTexture(textures[i]);
        invalidate();
      }
      if (queue.length) raf = requestAnimationFrame(pump);
    };
    heroFrames().forEach((f, i) =>
      f.ready.then((bitmap) => {
        if (!bitmap || cancelled) return;
        queue.push(i);
        raf ||= requestAnimationFrame(pump);
      }),
    );
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
    };
  }, [gl, textures, invalidate]);

  useFrame((_, delta) => tunnel.update(delta, size.width * dpr));

  // 첫 그리기 전에 셰이더(파이프라인)를 백그라운드에서 미리 컴파일한다 — 첫 프레임에서 컴파일하면 GPU가 0.2초쯤 멈춰
  // 로딩 화면이 끊긴다. 끝나면 로딩 화면에 준비됐다고 알린다(오래 걸리면 1.5초 뒤 그냥 진행).
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  const [warm, setWarm] = useState(false);
  useEffect(() => {
    let off = false;
    Promise.race([gl.compileAsync(scene, camera).catch(() => undefined), new Promise((r) => setTimeout(r, 1500))]).then(() => {
      heroStage.markReady();
      if (!off) setWarm(true);
    });
    return () => {
      off = true;
    };
  }, [gl, scene, camera]);

  // 보이는 동안 직접 프레임을 돌린다 — 화면 주사율 그대로 매 프레임(고객 피드백 11/20 "덜컹거림":
  // 초당 60장으로 줄이면 120·144Hz 화면에서 48~55장으로 고르지 않게 그려져 옆으로 움직이는 카드가 끊겨 보였다).
  // 저사양 단계에서는 초당 30장으로 고르게 그린다(못 따라가 들쭉날쭉 20~40장이 되는 것보다 덜 끊겨 보인다)
  useEffect(() => {
    if (!active || !warm) return;
    let raf = 0;
    let last = -Infinity;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (low && now - last < LOW_FRAME_MS) return;
      last = now;
      advance(now / 1000);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [active, warm, advance, low]);

  // 드래그: 화면에서 가운데 카드 폭만큼 끌면 한 자리 돈다
  useEffect(() => {
    heroStage.invalidate = invalidate;
    return bindDrag(layout);
  }, [layout, invalidate]);

  return (
    <>
      {tunnel.cards.map((card, i) => (
        <primitive key={i} object={card.mesh} />
      ))}
    </>
  );
}

/** 히어로 어디서든 좌우로 끌어 카드를 돌린다(로딩 연출이 끝난 뒤). 세로 스크롤은 그대로 둔다 */
function bindDrag(layout: TunnelLayout) {
  const section = document.querySelector<HTMLElement>("[data-hero]");
  if (!section) return;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const slotFrac = (layout.slots[0][1] - layout.slots[0][0]) / layout.w;
  const drag = heroStage.drag;
  let id = -1, lastX = 0, lastT = 0, v = 0;

  const down = (e: PointerEvent) => {
    if (e.button !== 0 || !section.querySelector('[data-hero-intro="done"]')) return;
    id = e.pointerId;
    lastX = e.clientX;
    lastT = e.timeStamp;
    v = 0;
    drag.held = true;
    drag.velocity = 0;
    section.setPointerCapture(id);
  };
  const move = (e: PointerEvent) => {
    if (e.pointerId !== id) return;
    const slots = (e.clientX - lastX) / (section.clientWidth * slotFrac);
    const dt = Math.max(1, e.timeStamp - lastT) / 1000;
    v = v * 0.6 + (slots / dt) * 0.4; // 최근 움직임 위주로 놓는 순간의 속도를 잡는다
    drag.pending += slots;
    lastX = e.clientX;
    lastT = e.timeStamp;
    heroStage.invalidate();
  };
  const up = (e: PointerEvent) => {
    if (e.pointerId !== id) return;
    id = -1;
    drag.held = false;
    // 멈췄다 놓으면 관성 없음, 동작 줄이기면 관성 없음
    drag.velocity = reduced.matches || e.timeStamp - lastT > 80 ? 0 : Math.max(-4, Math.min(4, v));
  };
  section.addEventListener("pointerdown", down);
  section.addEventListener("pointermove", move);
  section.addEventListener("pointerup", up);
  section.addEventListener("pointercancel", up);
  return () => {
    section.removeEventListener("pointerdown", down);
    section.removeEventListener("pointermove", move);
    section.removeEventListener("pointerup", up);
    section.removeEventListener("pointercancel", up);
    drag.held = false;
  };
}

/** 카드 텍스처 15장 — 처음엔 비어 있고, 이미지가 준비되면 Tunnel이 한 장씩 채워 올린다 */
function useTextures() {
  const [textures] = useState(() =>
    heroFrames().map(() => {
      const tex = new Texture();
      tex.colorSpace = SRGBColorSpace;
      tex.flipY = false; // 비트맵은 WebGL 대체 렌더러에서 뒤집기 설정이 무시되므로, 양쪽 모두 뒤집지 않고 셰이더가 맞춘다
      tex.generateMipmaps = true;
      tex.anisotropy = 8; // 기울어진 카드도 결 방향으로 또렷하게(축소본 치우침과 함께 계단 현상을 막는다)
      return tex;
    }),
  );
  useEffect(() => () => textures.forEach((t) => t.dispose()), [textures]);
  return textures;
}

/** 렌더러를 만들 수 없는 환경(WebGPU·WebGL 모두 불가)에서는 카드 없이 배경만 보인다 */
class Fallback extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    heroStage.markReady();
    return { failed: true };
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export default function HeroTunnel() {
  const [wide, setWide] = useState<boolean | null>(null);
  const [active, setActive] = useState(true);
  const [low, setLow] = useState(heroStage.lowPower);
  const textures = useTextures();

  useEffect(() => {
    const sync = () => setLow(heroStage.lowPower);
    heroStage.lowPowerListeners.add(sync);
    sync();
    return () => void heroStage.lowPowerListeners.delete(sync);
  }, []);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setWide(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    // 화면 밖·탭 숨김·동작 줄이기면 프레임을 돌리지 않는다
    let inView = true;
    const update = () => setActive(inView && !document.hidden && !reduced.matches);
    const io = new IntersectionObserver(([e]) => {
      inView = e.isIntersecting;
      update();
    });
    const el = document.querySelector("[data-hero-zone]") ?? document.querySelector("[data-hero]");
    if (el) io.observe(el);
    document.addEventListener("visibilitychange", update);
    reduced.addEventListener("change", update);
    update();
    return () => {
      mq.removeEventListener("change", sync);
      io.disconnect();
      document.removeEventListener("visibilitychange", update);
      reduced.removeEventListener("change", update);
    };
  }, []);

  if (wide === null) return null;
  return (
    <Fallback>
    <Canvas
      aria-hidden
      flat
      linear
      // 해상도: 보통 화면 배율 그대로(최대 2배), 저사양 1단계 1배, 그래픽 가속 없음(2단계) 0.75배
      dpr={low >= 2 ? 0.75 : low >= 1 ? 1 : [1, 2]}
      frameloop={active ? "never" : "demand"}
      gl={async (props) => {
        const renderer = new WebGPURenderer({ ...(props as object), alpha: true, antialias: false });
        try {
          await renderer.init();
        } catch (error) {
          heroStage.markReady(); // 렌더러를 못 만들면 로딩 화면이 기다리지 않는다(성공하면 Tunnel이 셰이더 준비 뒤 알린다)
          throw error;
        }
        return renderer;
      }}
    >
      <Tunnel layout={wide ? TUNNEL_LAYOUTS.desktop : TUNNEL_LAYOUTS.mobile} textures={textures} active={active} low={low > 0} />
    </Canvas>
    </Fallback>
  );
}
