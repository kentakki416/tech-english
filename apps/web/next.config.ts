import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [{ hostname: "avatars.githubusercontent.com", protocol: "https" }],
  },
  redirects: async () => [
    { destination: "/progress/history", permanent: true, source: "/history" },
  ],
}

export default nextConfig
