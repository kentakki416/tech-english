const baseConfig = require("@repo/eslint-config")
const { domainFeatureBoundary } = require("@repo/eslint-config/domain-boundary")

module.exports = [
  ...baseConfig,
  ...domainFeatureBoundary,
  {
    ignores: ["dist/**", "vitest.config.ts"],
  },
]
