/* eslint-disable no-console */
import { createHash } from "node:crypto"
import { mkdir, writeFile } from "node:fs/promises"
import path from "node:path"
import { parseArgs } from "node:util"

import { chromium, type Page } from "playwright"

import { buildJumpTable } from "../src/jump-table"
import { buildLanternTable, buildLanternTargets, LANTERN_ONLY_KEY, LANTERN_OUTPUT_DIR, LANTERN_TABLE_FILE, type LanternTarget } from "../src/lantern/lantern-targets"
import type { EncodedImage } from "../src/page/export-page"
import { buildExportTargets, type ExportTarget, JUMP_TABLE_FILE, LUMI_OUTPUT_DIR, WEBP_QUALITY } from "../src/targets"

import { buildHtml, bundlePage } from "./bundle-page"

/**
 * GPU で描くと機械やドライバで画素が変わり、書き出すたびにファイルが変わるので、ソフトウェア描画に固定する
 */
const SWIFTSHADER_ARGS = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]

const lumiOutputDir = path.resolve(__dirname, "../../..", LUMI_OUTPUT_DIR)
const lanternOutputDir = path.resolve(__dirname, "../../..", LANTERN_OUTPUT_DIR)

/**
 * 知らないオプション・値の無い `--only` は止める。打ち間違いのまま全部を書き出さないように
 */
const parseOnlyOption = (args: string[]) => {
  /**
   * `pnpm --filter … export -- --only …` では pnpm が `--` もそのまま渡す
   */
  const { values } = parseArgs({ args: args.filter((arg) => arg !== "--"), options: { only: { multiple: true, type: "string" } }, strict: true })
  if (values.only === undefined) return []
  const names = values.only.flatMap((value) => value.split(",")).filter(Boolean)
  if (names.length === 0) throw new Error("--only に書き出す名前が無い")
  return names
}

const renderTarget = async (page: Page, target: ExportTarget): Promise<EncodedImage> => {
  if (target.kind === "still") {
    return page.evaluate(async ([pose, sizePx, quality]) => window.lumiExporter.exportStill(pose, sizePx, quality), [target.pose, target.sizePx, WEBP_QUALITY] as const)
  }
  return page.evaluate(async ([framePx, quality]) => window.lumiExporter.exportJumpSheet(framePx, quality), [target.framePx, WEBP_QUALITY] as const)
}

const renderLanternTarget = async (page: Page, target: LanternTarget): Promise<EncodedImage> => {
  if (target.kind === "lantern-still") {
    return page.evaluate(async ([shape, sizePx, quality]) => window.lumiExporter.exportLanternStill(shape, sizePx, quality), [target.shape, target.sizePx, WEBP_QUALITY] as const)
  }
  return page.evaluate(async ([framePx, quality]) => window.lumiExporter.exportLanternSheet(framePx, quality), [target.framePx, WEBP_QUALITY] as const)
}

type RenderJob = {
  dir: string
  file: string
  maxBytes: number
  render: (page: Page) => Promise<EncodedImage>
}

const main = async () => {
  const only = parseOnlyOption(process.argv.slice(2))
  const lumiOnly = only.filter((name) => name !== LANTERN_ONLY_KEY)
  /**
   * `buildExportTargets` は空の一覧をルミの全部とみなすので、`--only` が蛍籠だけのときはルミを呼ばない
   */
  const targets = only.length > 0 && lumiOnly.length === 0 ? [] : buildExportTargets(lumiOnly)
  const lanternTargets = buildLanternTargets(only)
  const jobs: RenderJob[] = [
    ...targets.map((target) => ({ dir: lumiOutputDir, file: target.file, maxBytes: target.maxBytes, render: async (page: Page) => renderTarget(page, target) })),
    ...lanternTargets.map((target) => ({ dir: lanternOutputDir, file: target.file, maxBytes: target.maxBytes, render: async (page: Page) => renderLanternTarget(page, target) })),
  ]
  const html = buildHtml(await bundlePage("export-page"))
  const browser = await chromium.launch({ args: SWIFTSHADER_ARGS })
  const results: { bytes: number, file: string, maxBytes: number, opaqueBottomPx: number, sha256: string }[] = []
  try {
    const page = await browser.newPage({ deviceScaleFactor: 1 })
    /**
     * three はシェーダーのコンパイルの失敗を例外にせず console.error に出して部品を描かないだけなので、console の error も失敗として扱う
     */
    const pageErrors: string[] = []
    page.on("pageerror", (error) => pageErrors.push(String(error)))
    page.on("console", (message) => {
      if (message.type() === "error") pageErrors.push(message.text())
    })
    const assertNoPageErrors = () => {
      if (pageErrors.length > 0) throw new Error(`書き出しのページでエラーが出た: ${pageErrors.join("\n")}`)
    }
    await page.setContent(html)
    assertNoPageErrors()
    const rendererName = await page.evaluate(() => window.lumiExporter.readRendererName())
    if (!rendererName.includes("SwiftShader")) throw new Error(`SwiftShader で描いていない（${rendererName}）`)
    for (const job of jobs) {
      const { base64, opaqueBottomPx } = await job.render(page)
      assertNoPageErrors()
      const buffer = Buffer.from(base64, "base64")
      const file = path.join(job.dir, job.file)
      await mkdir(path.dirname(file), { recursive: true })
      await writeFile(file, buffer)
      results.push({ bytes: buffer.length, file: job.file, maxBytes: job.maxBytes, opaqueBottomPx, sha256: createHash("sha256").update(buffer).digest("hex").slice(0, 12) })
    }
    if (targets.some((target) => target.kind === "jump-sheet")) {
      await writeFile(path.join(lumiOutputDir, JUMP_TABLE_FILE), `${JSON.stringify(buildJumpTable(), null, 2)}\n`)
    }
    if (lanternTargets.some((target) => target.kind === "lantern-sheet")) {
      await writeFile(path.join(lanternOutputDir, LANTERN_TABLE_FILE), `${JSON.stringify(buildLanternTable(), null, 2)}\n`)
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
