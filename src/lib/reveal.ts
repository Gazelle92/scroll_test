/*
 * 화면 진입 등장 모션(components/motion/Reveal)에 쓰는 표시 — 서버·클라이언트 컴포넌트 어디서나 쓴다.
 */

/** 글자 덩어리에 붙이는 속성 — 화면에 들어오면 글자마다 아래에서 올라온다(components/motion/Reveal) */
export const reveal = () => ({ "data-reveal": "" });

/** 첫 그림 전에 숨김 상태를 켠다(동작 줄이기 설정이면 켜지 않음) */
export const REVEAL_BOOT = `if(!matchMedia("(prefers-reduced-motion: reduce)").matches)document.documentElement.classList.add("reveal-on")`;
