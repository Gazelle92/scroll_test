import { gsap, ScrollTrigger } from "./kit";

/**
 * 쇼릴 영상 상자 위 캔버스(WebGL) 등장 효과 — 모션 시안 우측 하단 상자의 "Video 1~5"(주소 ?fx=1~5, 고객 요청 12/15).
 * 영상 상자 위에 같은 크기 캔버스를 겹쳐 포스터(재생 중이면 영상 프레임)를 셰이더로 일그러뜨려 그리다가,
 * 화면에 들어오면 2초 남짓 동안 효과가 잦아들며 원래 그림이 되고, 그 순간 캔버스를 걷어 실제 영상에 넘긴다.
 *   1 Ripple: 가운데에서 물결이 퍼지며 출렁 · 2 Jelly: 젤리처럼 흔들리다 탄성 있게 멈춤 · 3 Pixel: 큰 픽셀 + RGB 갈라짐이 선명해짐
 *   4 Liquid: 노이즈 모양으로 녹아 나타나며 주황 빛 가장자리 · 5 Shockwave: 가운데로 빨려 들어간 줌 블러 + 색 갈라짐이 펴짐
 * 시안 자체의 쇼릴 효과(reelFx) 대신 쓴다. 위로 돌아가 시작선 아래로 내려가면 처음 상태로 되돌려 다시 볼 수 있다.
 */
export type ReelFx = 1 | 2 | 3 | 4 | 5;
export const REEL_FX: { id: ReelFx; name: string }[] = [
  { id: 1, name: "Ripple" },
  { id: 2, name: "Jelly" },
  { id: 3, name: "Pixel" },
  { id: 4, name: "Liquid" },
  { id: 5, name: "Shockwave" },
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
vec2 cover(vec2 uv){float rs=uRes.x/uRes.y,ri=uImg.x/uImg.y;vec2 s=rs>ri?vec2(1.,ri/rs):vec2(rs/ri,1.);return (uv-.5)*s+.5;}
vec4 tex(vec2 uv){return texture2D(uTex,cover(clamp(uv,0.,1.)));}
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p*=2.;a*=.5;}return v;}
void main(){
  vec2 uv=vUv;float e=1.-uP;vec2 c=vec2(.5);vec2 asp=vec2(uRes.x/uRes.y,1.);
  if(uMode==1){ // Ripple
    vec2 d=(uv-c)*asp;float r=length(d);
    float w=sin(r*34.-uT*9.)*exp(-r*1.8)*.09*e;
    uv+=normalize(d+1e-5)/asp*w;
    vec4 col=tex(uv);col.rgb+=vec3(1.,.45,.1)*max(0.,w)*6.;gl_FragColor=col;return;
  }
  if(uMode==2){ // Jelly
    float a=e*e*(1.+.6*sin(uT*14.));
    uv.x+=sin(uv.y*9.+uT*7.)*.09*a;uv.y+=sin(uv.x*7.-uT*6.)*.06*a;
    uv=c+(uv-c)*(1.+.14*a*sin(uT*10.));
    gl_FragColor=tex(uv);return;
  }
  if(uMode==3){ // Pixel
    float cells=mix(10.,900.,pow(uP,2.2));vec2 g=vec2(cells*asp.x,cells);
    vec2 q=uP>.995?uv:(floor(uv*g)+.5)/g;float s=.03*e;
    gl_FragColor=vec4(tex(q+vec2(s,0.)).r,tex(q).g,tex(q-vec2(s,0.)).b,1.);return;
  }
  if(uMode==4){ // Liquid
    float k=fbm(uv*vec2(3.*asp.x,3.)+uT*.15);
    float t=uP*1.35-.1;float m=smoothstep(t-.06,t,k);
    vec2 wob=vec2(fbm(uv*4.+uT*.3),fbm(uv*4.-uT*.3))-.5;
    vec4 col=tex(uv+wob*.06*e);
    float edge=smoothstep(.0,.06,abs(k-t+.03))  ;
    vec3 glow=vec3(1.,.35,0.)*(1.-edge)*e*2.;
    float a=1.-m; // 아직 안 녹은 곳은 검정(아래 실제 영상이 비치지 않게)
    gl_FragColor=vec4(mix(vec3(.03),col.rgb,a)+glow,1.);return;
  }
  // Shockwave
  vec2 d=uv-c;float z=1.-.65*e*e;vec3 acc=vec3(0.);
  for(int i=0;i<10;i++){float f=float(i)/9.;float sc=z+(1.-z)*f*.6;
    acc.r+=tex(c+d*sc*(1.+.07*e)).r;acc.g+=tex(c+d*sc).g;acc.b+=tex(c+d*sc*(1.-.07*e)).b;}
  vec3 col=acc/10.;col+=vec3(1.,.4,.1)*e*e*.6*smoothstep(.5,0.,length(d*asp));
  gl_FragColor=vec4(col,1.);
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
      ease: fx === 3 || fx === 4 ? "power2.inOut" : "power2.out",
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
