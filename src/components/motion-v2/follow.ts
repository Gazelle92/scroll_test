/**
 * 스크롤에 묶인 진행도(목표)를 스프링으로 따라가는 값(v2 모션 시안) — premotio처럼 스크롤 위치가 모양을 정하되,
 * 빠르게 스크롤해 목표가 한 번에 바뀌어도 건너뛰지 않고 스프링으로 따라잡는다(살짝 넘쳤다 돌아옴).
 * - w: 고유 진동수(rad/s, 클수록 빨리 따라감), zeta: 감쇠비(1 미만이면 넘침 — 0.7이면 약 5%)
 * - delay: 목표가 바뀐 것을 이만큼(초) 늦게 받는다 — 나란한 사진·카드가 차례로 따라오게
 * 자리를 잡으면 값이 정확히 목표가 되고 멈춘다(settled).
 */
export class Follow {
  x = 0;
  v = 0;
  goal = 0;
  private last = 0;
  private queue: [number, number][] = [];

  constructor(
    private w: number,
    private zeta: number,
    private delay = 0,
  ) {}

  get settled() {
    return this.x === this.goal && this.v === 0 && this.queue.length === 0;
  }

  /** 새 목표(time: 지금 시각, 초) */
  to(goal: number, time: number) {
    if (goal === this.last) return;
    this.last = goal;
    if (this.delay > 0) this.queue.push([time + this.delay, goal]);
    else this.goal = goal;
  }

  /** 바로 그 자리로(움직임 없이) */
  jump(value: number) {
    this.queue.length = 0;
    this.last = this.goal = this.x = value;
    this.v = 0;
  }

  /** dt초만큼 따라간다(1/240초씩 나눠 계산 — 프레임이 길어도 튀지 않게) */
  step(dt: number, time: number) {
    while (this.queue.length && this.queue[0][0] <= time) this.goal = this.queue.shift()![1];
    if (this.x === this.goal && this.v === 0) return;
    const { w, zeta } = this;
    let left = Math.min(dt, 0.1);
    while (left > 1e-6) {
      const h = Math.min(left, 1 / 240);
      this.v += (w * w * (this.goal - this.x) - 2 * zeta * w * this.v) * h;
      this.x += this.v * h;
      left -= h;
    }
    if (Math.abs(this.goal - this.x) < 1e-4 && Math.abs(this.v) < 1e-3) {
      this.x = this.goal;
      this.v = 0;
    }
  }
}
