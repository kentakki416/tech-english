import { existsSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { gzipSync } from "node:zlib"

import { buildLumiMotionSrc, buildLumiStillSrc, LUMI_POSES } from "@/components/ui/lumi-poses"

import { buildLumiMotionSvg } from "../../../scripts/lumi-motion/build-lumi-motion-svg"
import { buildLumiMotionFileName, forTesting, listLumiStillFileNames, LUMI_DIR, LUMI_MOTION_CSS_PATH } from "../../../scripts/lumi-motion/lumi-files"

const { listLumiMotionFileNames } = forTesting

const REQUIRED_PARTS = [
  "lumi-halo",
  "lumi-feet",
  "lumi-breath",
  "lumi-wing-l",
  "lumi-wing-r",
  "lumi-lantern",
  "lumi-body",
  "lumi-head",
  "lumi-antenna-l",
  "lumi-antenna-r",
  "lumi-mouth",
]

const TUCKED_FEET_POSES = ["celebrate", "fly", "jump"]

const STILL_MAX_GZIP_BYTES = 2048

const MOTION_MAX_GZIP_BYTES = 4096

const PUBLIC_DIR = join(LUMI_DIR, "..", "..")

const lumiMotionCss = readFileSync(LUMI_MOTION_CSS_PATH, "utf8")

/**
 * ルミの絵のフォルダのファイルを、文字列で読む
 */
const readLumiFile = (fileName: string): string => readFileSync(join(LUMI_DIR, fileName), "utf8")

/**
 * 静止画のファイル名（`lumi-{ポーズ}.svg`）から、ポーズの名前を取り出す
 */
const extractPose = (stillFileName: string): string => stillFileName.replace(/^lumi-/, "").replace(/\.svg$/, "")

/**
 * SVG の g に付いた class を、全部並べて返す
 */
const listGroupClasses = (svg: string): string[] =>
  [...svg.matchAll(/<g\b[^>]*\bclass="([^"]*)"/g)].flatMap(match => match[1].split(/\s+/))

const KEYFRAMES_PATTERN = /@keyframes\s+([\w-]+)\s*\{((?:[^{}]*\{[^{}]*\})*)[^{}]*\}/g

/**
 * CSS で transform を当てる規則（transform の宣言か、transform を含む keyframes の animation）の class を集め、名前順に重ならないように返す。
 * 規則の最後の単純セレクタの class を取る（CSS の transform は、keyframes の中を含めて要素の transform 属性を上書きし、静止の形を崩す）
 */
const listCssTransformedClasses = (motionCss: string): string[] => {
  const cssWithoutComments = motionCss.replace(/\/\*[\s\S]*?\*\//g, "")
  const transformKeyframes = new Set(
    [...cssWithoutComments.matchAll(KEYFRAMES_PATTERN)]
      .filter(match => match[2].includes("transform"))
      .map(match => match[1]),
  )
  const classes = [...cssWithoutComments.replace(KEYFRAMES_PATTERN, "").matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .filter(([, , body]) =>
      /(^|;)\s*transform\s*:/.test(body)
      || [...body.matchAll(/animation(?:-name)?\s*:\s*([^;]+)/g)].some(match => match[1].split(/[\s,]+/).some(token => transformKeyframes.has(token))))
    .flatMap(([, selectors]) => selectors.split(",").map(selector => selector.trim().split(/\s+/).at(-1) ?? ""))
    .flatMap(compound => [...compound.matchAll(/\.([a-zA-Z][\w-]*)/g)].map(match => match[1]))
  return [...new Set(classes)].sort()
}

/**
 * SVG の中で transform 属性を持つ要素の class を、全部並べて返す
 */
const listClassesWithTransformAttribute = (svg: string): string[] =>
  [...svg.matchAll(/<[a-zA-Z][^>]*>/g)]
    .map(match => match[0])
    .filter(tag => /\stransform="/.test(tag))
    .flatMap(tag => tag.match(/\sclass="([^"]*)"/)?.[1].split(/\s+/) ?? [])

const cssTransformedClasses = listCssTransformedClasses(lumiMotionCss)

/**
 * SVG の中の id を、全部並べて返す
 */
const listIds = (svg: string): string[] => [...svg.matchAll(/\bid="([^"]+)"/g)].map(match => match[1])

/**
 * SVG の中で参照している id（`url(#…)`・`href="#…"`・aria-labelledby）を、全部並べて返す
 */
const listReferences = (svg: string): string[] => [
  ...[...svg.matchAll(/url\(#([^)]+)\)/g)].map(match => match[1]),
  ...[...svg.matchAll(/\bhref="#([^"]+)"/g)].map(match => match[1]),
  ...[...svg.matchAll(/\baria-labelledby="([^"]+)"/g)].flatMap(match => match[1].split(/\s+/)),
]

/**
 * SVG のルミの足（lumi-feet の g の中の楕円）の下端の y（cy + ry の最大）を返す
 */
const calculateFeetBottom = (svg: string): number => {
  const feetGroupMarkup = svg.match(/<g class="lumi-feet"[^>]*>([\s\S]*?)<\/g>/)?.[1] ?? ""
  return Math.max(...[...feetGroupMarkup.matchAll(/<ellipse\b[^>]*>/g)].map(match =>
    Number(match[0].match(/\scy="([^"]+)"/)?.[1]) + Number(match[0].match(/\sry="([^"]+)"/)?.[1])))
}

const stillFileNames = listLumiStillFileNames()

describe("public/characters/lumi のルミの SVG", () => {
  describe("ファイルのそろい", () => {
    it("静止画のポーズは LUMI_POSES と同じ", () => {
      expect(stillFileNames.map(extractPose)).toEqual([...LUMI_POSES].sort())
    })

    it("静止画ごとに動く版があり、静止画の無い動く版が無い", () => {
      expect(listLumiMotionFileNames()).toEqual(stillFileNames.map(buildLumiMotionFileName).sort())
    })

    it.each(LUMI_POSES)("%s の静止画と動く版の src が public のファイルを指す", (pose) => {
      expect(existsSync(join(PUBLIC_DIR, buildLumiStillSrc(pose)))).toBe(true)
      expect(existsSync(join(PUBLIC_DIR, buildLumiMotionSrc(pose)))).toBe(true)
    })

    it("CSS から集めた transform を当てる class に、呼吸・首・触角・羽・腕・黒目・まぶた・小物が入る", () => {
      expect(cssTransformedClasses).toEqual(expect.arrayContaining([
        "lumi-antenna-l",
        "lumi-antenna-r",
        "lumi-arm-l",
        "lumi-arm-r",
        "lumi-breath",
        "lumi-fx-confetti",
        "lumi-fx-drop",
        "lumi-fx-lines",
        "lumi-fx-point",
        "lumi-fx-question",
        "lumi-halo",
        "lumi-head",
        "lumi-lid",
        "lumi-pupil",
        "lumi-wing-l",
        "lumi-wing-r",
        "lumi-z",
      ]))
    })
  })

  describe.each(stillFileNames)("%s", (stillFileName) => {
    const pose = extractPose(stillFileName)
    const still = readLumiFile(stillFileName)
    const motion = readLumiFile(buildLumiMotionFileName(stillFileName))

    it("コミットした動く版が、静止画からその場で作った動く版と一致する（作り直し忘れが無い）", () => {
      expect(motion).toBe(buildLumiMotionSvg(still, lumiMotionCss))
    })

    it("ルートの class が lumi lumi--{ポーズ}", () => {
      expect(still).toMatch(new RegExp(`<svg\\b[^>]*\\bclass="lumi lumi--${pose}"`))
    })

    it("決まった部品の g を全部持ち、目は左右の両方か両方無く、目があればまぶたの色を持つ", () => {
      const classes = listGroupClasses(still)
      const eyeCount = ["lumi-eye-l", "lumi-eye-r"].filter(part => classes.includes(part)).length

      expect(REQUIRED_PARTS.filter(part => !classes.includes(part))).toEqual([])
      expect([0, 2]).toContain(eyeCount)
      if (eyeCount === 2) expect(listIds(still)).toContain(`lumi-${pose}-lid`)
      expect(listIds(still)).toContain(`lumi-${pose}-blur3`)
    })

    it("CSS が transform を当てる要素に transform 属性が無い（動く版）", () => {
      expect(listClassesWithTransformAttribute(motion).filter(part => cssTransformedClasses.includes(part))).toEqual([])
    })

    it.each([["静止画", still], ["動く版", motion]])("%s の id はすべて lumi-{ポーズ}- で始まり、参照は 1 つ以上あって同じファイルの id を指す", (_, svg) => {
      const ids = listIds(svg)

      const references = listReferences(svg)

      expect(ids).toContain(`lumi-${pose}-title`)
      expect(ids.filter(id => !id.startsWith(`lumi-${pose}-`))).toEqual([])
      expect(references.length).toBeGreaterThan(0)
      expect(references.filter(reference => !ids.includes(reference))).toEqual([])
    })

    it("gzip 後、静止画は 2KB 以下、動く版は 4KB 以下", () => {
      expect(gzipSync(still).length).toBeLessThanOrEqual(STILL_MAX_GZIP_BYTES)
      expect(gzipSync(motion).length).toBeLessThanOrEqual(MOTION_MAX_GZIP_BYTES)
    })

    it.skipIf(TUCKED_FEET_POSES.includes(pose))("足の下の端が idle と同じ", () => {
      expect(calculateFeetBottom(still)).toBe(calculateFeetBottom(readLumiFile("lumi-idle.svg")))
    })
  })
})
