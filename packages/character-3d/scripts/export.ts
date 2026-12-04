/* eslint-disable no-console */
import { createHash } from "node:crypto"
import { mkdir, writeFile } from "node:fs/promises"
import path from "node:path"

import { chromium, type Page } from "playwright"

import { buildJumpTable } from "../src/jump-table"
import type { EncodedImage } from "../src/page/export-page"
import { buildExportTargets, type ExportTarget, JUMP_TABLE_FILE, LUMI_OUTPUT_DIR, WEBP_QUALITY } from "../src/targets"

import { buildHtml, bundlePage } from "./bundle-page"

/**
 * GPU で描くと機械やドライバで画素が変わり、書き出すたびにファイルが変わるので、ソフトウェア描画に固定する
 */
const SWIFTSHADER_ARGS = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]

const outputDir = path.resolve(__dirname, "../../..", LUMI_OUTPUT_DIR)

const parseOnlyOption = (argv: string[]) => {
  const index = argv.indexOf("--only")
  return index < 0 ? [] : (argv[index + 1] ?? "").split(",").filter(Boolean)
}

const renderTarget = async (page: Page, target: ExportTarget): Promise<EncodedImage> => {
  if (target.kind === "still") {
    return page.evaluate(async ([pose, sizePx, quality]) => window.lumiExporter.exportStill(pose, sizePx, quality), [target.pose, target.sizePx, WEBP_QUALITY] as const)
  }
  return page.evaluate(async ([framePx, quality]) => window.lumiExporter.exportJumpSheet(framePx, quality), [target.framePx, WEBP_QUALITY] as const)
}

const main = async () => {
  const targets = buildExportTargets(parseOnlyOption(process.argv))
  const html = buildHtml(await bundlePage("export-page"))
  const browser = await chromium.launch({ args: SWIFTSHADER_ARGS })
  const results: { bytes: number, file: string, maxBytes: number, opaqueBottomPx: number, sha256: string }[] = []
  try {
    const page = await browser.newPage({ deviceScaleFactor: 1 })
    page.on("pageerror", (error) => console.error(error))
    await page.setContent(html)
    const rendererName = await page.evaluate(() => window.lumiExporter.readRendererName())
    if (!rendererName.includes("SwiftShader")) throw new Error(`SwiftShader で描いていない（${rendererName}）`)
    await mkdir(path.join(outputDir, "motion"), { recursive: true })
    for (const target of targets) {
      const { base64, opaqueBottomPx } = await renderTarget(page, target)
      const buffer = Buffer.from(base64, "base64")
      await writeFile(path.join(outputDir, target.file), buffer)
      results.push({ bytes: buffer.length, file: target.file, maxBytes: target.maxBytes, opaqueBottomPx, sha256: createHash("sha256").update(buffer).digest("hex").slice(0, 12) })
    }
    if (targets.some((target) => target.kind === "jump-sheet")) {
      await writeFile(path.join(outputDir, JUMP_TABLE_FILE), `${JSON.stringify(buildJumpTable(), null, 2)}\n`)
    }
  } finally {
    await browser.close()
  }
  console.table(results.map((r) => ({ bottom: r.opaqueBottomPx, file: r.file, kb: (r.bytes / 1024).toFixed(1), max: (r.maxBytes / 1024).toFixed(0), sha256: r.sha256 })))
  const over = results.filter((r) => r.bytes > r.maxBytes)
  if (over.length > 0) throw new Error(`大きさの上限を超えた: ${over.map((r) => r.file).join(", ")}`)
}

main().catch((error: unknown) => {
  console.error(error)
  process.exit(1)
})
