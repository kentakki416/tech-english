const baseConfig = require("@repo/eslint-config")
const { domainBoundary } = require("@repo/eslint-config/domain-boundary")

module.exports = [...baseConfig, ...domainBoundary]
