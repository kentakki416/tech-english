import { readFileSync } from "node:fs"
import { join } from "node:path"

import { buildLumiMotionFileName, listLumiStillFileNames, LUMI_DIR } from "../../../scripts/lumi-motion/lumi-files"

/**
 * SVG の文字列を XML として読み、読めなければパーサのエラーの文を、読めれば null を返す
 */
const findXmlError = (svg: string): string | null =>
  new DOMParser().parseFromString(svg, "image/svg+xml").querySelector("parsererror")?.textContent ?? null

// 動く版は文字列で差し込んで作るので、差し込みが壊れると、作り直し忘れのテストも（その場で作るものも同じく壊れて）通る。
// img で読む SVG は壊れると何も出ず、エラーも出ないので、XML として読めるかを見る
describe.each(listLumiStillFileNames())("%s", (stillFileName) => {
  it.each([stillFileName, buildLumiMotionFileName(stillFileName)])("%s は XML として読める", (fileName) => {
    expect(findXmlError(readFileSync(join(LUMI_DIR, fileName), "utf8"))).toBeNull()
  })
})
