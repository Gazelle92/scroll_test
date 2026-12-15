import { gsap, ScrollTrigger } from "./kit";

/**
 * (12/15 고객 요청으로 일단 뺌 — 어디에서도 쓰지 않는다. 다시 쓸 때는 VariantShell에서 reelCanvas를 부르고 RefCredit에 Video 줄을 단다)
 * 쇼릴 영상 상자 위 캔버스(WebGL) 등장 효과 — 모션 시안 우측 하단 상자의 "Video 1~5"(주소 ?fx=1~5, 고객 요청 12/15).
 * 영상 상자 위에 같은 크기 캔버스를 겹쳐 포스터(재생 중이면 영상 프레임)를 셰이더로 그리다가, 화면에 들어오면 효과가 잦아들며
 * 원래 그림이 되고 그 순간 캔버스를 걷어 실제 영상에 넘긴다. 지금 디자인의 요소만 쓴다(고객 피드백 12/15 "연속성"):
 * 로고 획·기존 영상 펼침의 사선 기울기, 브랜드 주황 #fa4e0a, 히어로 주황 빛 번짐, 카드 터널, 로딩 상자의 lighten 합성.
 *   1 Slash: 로고 기울기의 띠 5개가 가운데부터 벌어지며 드러남 · 2 Glow: 아래에서 주황 빛이 솟고 그 빛 위로 영상이 비침
 *   3 Cards: 카드 7장으로 갈라져 터널 깊이를 두었다가 맞붙음 · 4 Burn: 로고 기울기 방향으로 타들어가며 주황 가장자리
 *   5 Ripple: 부드러운 물결로 출렁이며 마루에 주황 빛
 * 시안 자체의 쇼릴 효과(reelFx) 대신 쓴다. 위로 돌아가 시작선 아래로 내려가면 처음 상태로 되돌려 다시 볼 수 있다.
 */
export type ReelFx = 1 | 2 | 3 | 4 | 5;
export const REEL_FX: { id: ReelFx; name: string }[] = [
  { id: 1, name: "Slash" },
  { id: 2, name: "Glow" },
  { id: 3, name: "Cards" },
  { id: 4, name: "Burn" },
  { id: 5, name: "Ripple" },
];

/** 주소의 ?fx= 값(1~5), 없으면 0 */
export function readFx(): ReelFx | 0 {
  if (typeof window === "undefined") return 0;
  const n = Number(new URLSearchParams(window.location.search).get("fx"));
  return n >= 1 && n <= 5 ? (n as ReelFx) : 0;
}

/** 효과 번호 바꾸기(새로고침 없이) — 주소를 고치고 알린다(VariantShell이 모션을 다시 걸고 영상 쪽으로 스크롤) */
export const FX_EVENT = "variant-fx";
export function setFx(fx: ReelFx | 0) {
  const url = new URL(window.location.href);
  if (fx) url.searchParams.set("fx", String(fx));
  else url.searchParams.delete("fx");
  history.replaceState(history.state, "", url);
  window.dispatchEvent(new Event(FX_EVENT));
}

const VERT = `attribute vec2 p;varying vec2 vUv;void main(){vUv=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;
const FRAG = `precision mediump float;
uniform sampler2D uTex;uniform vec2 uRes;uniform vec2 uImg;uniform float uP;uniform float uT;uniform int uMode;
varying vec2 vUv;
const vec3 BRAND=vec3(.980,.306,.039); // --color-brand #fa4e0a
const vec3 PAGE=vec3(.898);            // --color-bg #e5e5e5(영상 상자 바깥 바탕)
vec2 cover(vec2 uv){float rs=uRes.x/uRes.y,ri=uImg.x/uImg.y;vec2 s=rs>ri?vec2(1.,ri/rs):vec2(rs/ri,1.);return (uv-.5)*s+.5;}
vec4 tex(vec2 uv){return texture2D(uTex,cover(clamp(uv,0.,1.)));}
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p*=2.;a*=.5;}return v;}
// 로고 획·기존 영상 펼침(평행사변형)과 같은 기울기: 위에서 아래로 내려가며 오른쪽으로 0.262(폭 기준)
float slant(vec2 uv){return uv.x-.262*(1.-uv.y);}
void main(){
  vec2 uv=vUv;float p=uP;float e=1.-p;vec4 img=tex(uv);
  if(uMode==1){ // Slash — 로고 획 기울기의 띠 5개가 가운데부터 차례로 벌어지며 영상이 드러난다(기존 평행사변형 펼침의 확장)
    float s=(slant(uv)+.262)/1.262;float k=s*5.;float i=floor(k);float l=fract(k);
    float d=abs(i-2.);float q=clamp((p*1.5-d*.12),0.,1.);q=1.-pow(1.-q,3.);
    float hw=q*.5;float inside=step(abs(l-.5),hw);
    float edge=inside*(1.-smoothstep(0.,.025,hw-abs(l-.5)))*step(q,.999);
    vec3 col=mix(PAGE,img.rgb,inside);col=mix(col,BRAND,edge);
    gl_FragColor=vec4(col,1.);return;
  }
  if(uMode==2){ // Glow — 히어로처럼 아래에서 주황 빛이 아치로 솟고, 로딩 상자처럼 그 빛 위로 영상이 밝은 부분부터 비친다
    vec2 a=(uv-vec2(.5,-.35+p*1.1))*vec2(uRes.x/uRes.y*.55,1.);float g=exp(-dot(a,a)*3.2);
    vec3 glow=mix(vec3(.02,0.,0.),BRAND,clamp(g*1.4,0.,1.));
    float r=smoothstep(.15,1.,p+g*.3);
    vec3 col=max(glow*(1.-p*.85),img.rgb*r); // lighten 합성(로딩 상자와 같은 방식)
    gl_FragColor=vec4(mix(col,img.rgb,smoothstep(.85,1.,p)),1.);return;
  }
  if(uMode==3){ // Cards — 히어로 카드 터널처럼 세로 카드 7장으로 갈라져 깊이 차이(바깥 카드가 크다)를 두었다가 한 장으로 맞붙는다
    float N=7.;float c=floor(uv.x*N);float lx=fract(uv.x*N);float gap=.06*e;
    float d=abs(c-3.)/3.;float hs=1.-.45*e*(1.-d);
    float y=.5+(uv.y-.5)/hs;float sk=(c-3.)*.04*e;y+=sk*(lx-.5);
    float on=step(gap*.5,lx)*step(lx,1.-gap*.5)*step(0.,y)*step(y,1.);
    vec3 col=tex(vec2(uv.x,y)).rgb*(1.-.35*e*(1.-d));
    gl_FragColor=vec4(mix(PAGE,col,on),1.);return;
  }
  if(uMode==4){ // Burn — 로고 기울기 방향으로 왼쪽 위부터 타들어가듯 드러나며 가장자리가 브랜드 주황으로 빛난다
    float s=(slant(uv)+.262)/1.262;float k=s*.75+fbm(uv*vec2(5.*uRes.x/uRes.y,5.)+uT*.2)*.35;
    float t=p*1.25-.05;float m=smoothstep(t-.03,t,k);
    float edge=1.-smoothstep(0.,.05,abs(k-t));
    vec3 col=mix(img.rgb,PAGE,m);col=mix(col,BRAND,edge*e*1.4);
    gl_FragColor=vec4(col,1.);return;
  }
  // Ripple — 가운데에서 부드러운 물결이 퍼지며 출렁이고, 물결 마루에 브랜드 주황 빛이 맺혔다 사라진다
  vec2 asp=vec2(uRes.x/uRes.y,1.);vec2 d=(uv-.5)*asp;float r=length(d);
  float w=sin(r*26.-uT*7.)*exp(-r*1.6)*.06*e*e;
  vec4 col=tex(uv+normalize(d+1e-5)/asp*w);
  col.rgb=mix(col.rgb,BRAND,clamp(w*12.,0.,1.)*.6);
  gl_FragColor=col;
}`;

export function reelCanvas(reel: HTMLElement, fx: ReelFx, undo: (fn: () => void) => void) {
  const video = reel.querySelector("video");
  const poster = video?.getAttribute("poster");
  if (!video || !poster) return;
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:4";
  reel.append(canvas);
  const gl = canvas.getContext("webgl", { premultipliedAlpha: false, alpha: true });
  if (!gl) return canvas.remove();
  const sh = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error("[reelCanvas]", gl.getShaderInfoLog(s));
    return s;
  };
  const prog = gl.createProgram()!;
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, "p");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const u = (name: string) => gl.getUniformLocation(prog, name);
  const uRes = u("uRes"), uImg = u("uImg"), uP = u("uP"), uT = u("uT");
  gl.uniform1i(u("uMode"), fx);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  for (const [k, v] of [
    [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
    [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
  ])
    gl.texParameteri(gl.TEXTURE_2D, k, v);

  let ready = false;
  const img = new Image();
  img.onload = () => {
    ready = true;
    upload(img, img.naturalWidth, img.naturalHeight);
    draw();
  };
  img.src = poster;
  const upload = (src: TexImageSource, w: number, h: number) => {
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    gl.uniform2f(uImg, w, h);
  };
  const size = () => {
    const dpr = Math.min(devicePixelRatio, 1.5);
    const w = Math.round(reel.clientWidth * dpr), h = Math.round(reel.clientHeight * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      Object.assign(canvas, { width: w, height: h });
      gl.viewport(0, 0, w, h);
    }
    gl.uniform2f(uRes, w, h);
  };
  const state = { p: 0 };
  let t0 = performance.now();
  const draw = () => {
    if (!ready) return;
    size();
    if (!video.paused && video.readyState >= 2) upload(video, video.videoWidth, video.videoHeight);
    gl.uniform1f(uP, state.p);
    gl.uniform1f(uT, (performance.now() - t0) / 1000);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  // 효과가 도는 동안만 매 프레임, 시작 전에는 흔들리는 대기 화면(가벼운 30fps)
  let raf = 0;
  let last = 0;
  const loop = (now: number) => {
    raf = requestAnimationFrame(loop);
    if (!tween?.isActive() && now - last < 33) return;
    last = now;
    draw();
  };
  const io = new IntersectionObserver(([e]) => {
    cancelAnimationFrame(raf);
    if (e.isIntersecting && canvas.style.display !== "none") raf = requestAnimationFrame(loop);
  });
  io.observe(reel);

  let tween: gsap.core.Tween | undefined;
  const play = () => {
    tween?.kill();
    t0 = performance.now();
    tween = gsap.to(state, {
      p: 1,
      duration: fx === 2 ? 3 : 2.8,
      ease: fx === 5 ? "power2.out" : "power2.inOut",
      onComplete: () => {
        draw();
        gsap.to(canvas, { autoAlpha: 0, duration: 0.35, onComplete: () => (canvas.style.display = "none", cancelAnimationFrame(raf)) });
      },
    });
  };
  const reset = () => {
    tween?.kill();
    state.p = 0;
    canvas.style.display = "";
    gsap.set(canvas, { autoAlpha: 1 });
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(loop);
  };
  ScrollTrigger.create({ trigger: reel, start: "top 60%", onEnter: play, onLeaveBack: reset });

  undo(() => {
    tween?.kill();
    cancelAnimationFrame(raf);
    io.disconnect();
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    canvas.remove();
  });
}
