/**
 * 스크롤 빠르기에 따라 이미지가 살짝 휘는 값(v2 모션 시안 공통) — tanh(v/2400)×1.1(-1.1 ~ 1.1),
 * 빨리 휘고(0.06초) 천천히 펴진다(0.4초). 매 프레임 스크롤 위치와 지난 시간(초)을 넣으면 지금 값을 준다.
 */
export function velocityBend() {
  let bend = 0;
  let prev = NaN;
  return (scroll: number, dt: number) => {
    if (!(dt > 0)) return bend;
    const v = Number.isNaN(prev) ? 0 : (scroll - prev) / dt;
    prev = scroll;
    const target = Math.tanh(v / 2400) * 1.1;
    bend += (target - bend) * (1 - Math.exp(-dt / (Math.abs(target) > Math.abs(bend) ? 0.06 : 0.4)));
    if (Math.abs(bend) < 1e-3) bend = 0;
    return bend;
  };
}

/** 휨 값(-1.1 ~ 1.1)을 위아래로 기우는 변형으로 — 쇼릴·필름은 6배(최대 약 6.6도) */
export const tilt = (bend: number, deg = 6) => (bend ? `perspective(1600px) rotateX(${(bend * deg).toFixed(3)}deg)` : "");
