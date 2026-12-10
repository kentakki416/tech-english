const baseConfig = require("@repo/eslint-config")
const { domainCoreBoundary } = require("@repo/eslint-config/domain-boundary")

module.exports = [...baseConfig, ...domainCoreBoundary]
