import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  // ホームと文法の節の行き来で、React の <ViewTransition> の動き（マスに入る・マスから出る）を使う。取り下げるときは、この行と、ホームの layout・文法の節の頁の <ViewTransition> の包みを消す
  experimental: {
    viewTransition: true,
  },
  images: {
    remotePatterns: [{ hostname: "avatars.githubusercontent.com", protocol: "https" }],
  },
  /**
   * 古い学習履歴の URL（`/history`）を、今の URL（`/progress/history`）へ恒久的に移す
   */
  redirects: async () => [
    { destination: "/progress/history", permanent: true, source: "/history" },
  ],
}

export default nextConfig
