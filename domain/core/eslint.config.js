const baseConfig = require("@repo/eslint-config")
const { domainBoundaryForBrowser } = require("@repo/eslint-config/domain-boundary")

module.exports = [...baseConfig, ...domainBoundaryForBrowser]
