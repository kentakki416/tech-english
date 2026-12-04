import path from "node:path"

import { build } from "esbuild"

export const bundlePage = async (entry: "export-page" | "preview-page") => {
  const result = await build({
    bundle: true,
    entryPoints: [path.resolve(__dirname, `../src/page/${entry}.ts`)],
    format: "iife",
    minify: true,
    platform: "browser",
    target: "chrome120",
    write: false,
  })
  return result.outputFiles[0].text
}

export const buildHtml = (script: string, body = "") => `<!doctype html><html lang="ja"><head><meta charset="utf-8"><link rel="icon" href="data:,"><title>character-3d</title></head><body>${body}<script>${script.replace(/<\/script/gi, "<\\/script")}</script></body></html>`
