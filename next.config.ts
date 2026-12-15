import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // 개발 서버 화면 왼쪽 아래의 Next.js 표시(N · Cache disabled 배지)를 끈다 — 검수 화면에 보이지 않게
  devIndicators: false,
  partialPrefetching: true,
  // 이미지·영상·글꼴: 브라우저와 CDN이 오래 들고 있게 한다(파일을 바꾸면 하루 안에 새것으로 확인)
  async headers() {
    const cache = [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=2592000" }];
    return ["/images/:path*", "/media/:path*", "/fonts/:path*"].map((source) => ({ source, headers: cache }));
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
