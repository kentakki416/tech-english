import type { NextConfig } from "next"

const nextConfig: NextConfig = {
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
