import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  /**
   * webpack で build するとき、.svg の import を @svgr/webpack で React のコンポーネントにする
   */
  webpack(config) {
    config.module.rules.push({
      test: /\.svg$/,
      use: ["@svgr/webpack"],
    })
    return config
  },
  turbopack: {
    rules: {
      "*.svg": {
        loaders: ["@svgr/webpack"],
        as: "*.js",
      },
    },
  },
}

export default nextConfig
