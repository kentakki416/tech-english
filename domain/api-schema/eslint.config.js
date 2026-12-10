const baseConfig = require("@repo/eslint-config")
const { apiSchemaBoundary } = require("@repo/eslint-config/domain-boundary")

module.exports = [...baseConfig, ...apiSchemaBoundary]
