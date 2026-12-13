import { createHash } from "node:crypto"
import { mkdirSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"

import subsetFont from "subset-font"

/**
 * 元の書体は google/fonts の Rubik（可変）。取り直しても同じファイルになるよう commit を固定し、中身を SHA-256 で確かめる
 */
const SOURCE_COMMIT = "765b99f8e53c5919b24c2dac03ee16c835a9b197"

const SOURCE_BASE_URL = `https://raw.githubusercontent.com/google/fonts/${SOURCE_COMMIT}/ofl/rubik`

const SOURCE_FONT_SHA256 = "1b3a7437ba2af80e465e773ed60c5036d1ba6ace492d89046dbcf18fb31e4e88"

const OUTPUT_DIR = resolve(import.meta.dirname, "../src/fonts/rubik")

const WEIGHTS = [700, 800, 900] as const

/**
 * ASCII の表示できる文字（U+0020〜U+007E）
 */
const SUBSET_TEXT = Array.from({ length: 0x7e - 0x20 + 1 }, (_, offset) => String.fromCharCode(0x20 + offset)).join("")

/**
 * name テーブルの license の文（13）と URL（14）。harfbuzz は既定で 0〜6 だけを残すので、OFL の表記をファイルに残すために足す
 */
const LICENSE_NAME_IDS = [13, 14]

/**
 * URL の中身を取り、Buffer で返す。応答が成功（2xx）でなければ throw する
 */
const fetchBuffer = async (url: string): Promise<Buffer> => {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`${url} を取れない（${response.status}）`)
  return Buffer.from(await response.arrayBuffer())
}

/**
 * Rubik の可変の書体を取り、太さごとに静的にして ASCII の字形だけを切り出した woff2 と、OFL の文を src/fonts/rubik に書き出す
 */
const writeRubikSubsets = async () => {
  const sourceFont = await fetchBuffer(`${SOURCE_BASE_URL}/Rubik%5Bwght%5D.ttf`)
  const sourceFontSha256 = createHash("sha256").update(sourceFont).digest("hex")
  if (sourceFontSha256 !== SOURCE_FONT_SHA256) throw new Error(`Rubik の SHA-256 が合わない（${sourceFontSha256}）`)

  mkdirSync(OUTPUT_DIR, { recursive: true })
  for (const weight of WEIGHTS) {
    const subset = await subsetFont(sourceFont, SUBSET_TEXT, {
      preserveNameIds: LICENSE_NAME_IDS,
      targetFormat: "woff2",
      variationAxes: { wght: weight },
    })
    writeFileSync(resolve(OUTPUT_DIR, `rubik-${weight}.woff2`), subset)
  }
  writeFileSync(resolve(OUTPUT_DIR, "OFL.txt"), await fetchBuffer(`${SOURCE_BASE_URL}/OFL.txt`))
}

writeRubikSubsets().catch((error: unknown) => {
  console.error(error)
  process.exit(1)
})
