import localFont from "next/font/local";

/** Asta Sans Medium (latin) — display type. OFL 1.1, 42dot. */
export const astaSans = localFont({
  src: "../fonts/AstaSans-Medium-latin.woff2",
  weight: "500",
  style: "normal",
  display: "swap",
  variable: "--font-asta",
  fallback: ["Pretendard", "system-ui", "sans-serif"],
});

/*
 * Pretendard Medium is self-hosted as a unicode-range dynamic subset
 * (src/styles/pretendard-medium.css → public/fonts/pretendard) so only
 * the Korean glyph chunks actually used on a page are downloaded.
 */
