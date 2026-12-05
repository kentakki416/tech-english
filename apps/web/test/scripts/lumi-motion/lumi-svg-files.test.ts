import { readFileSync } from "node:fs"
import { join } from "node:path"
import { gzipSync } from "node:zlib"

import { LUMI_POSES } from "@/components/ui/lumi-poses"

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

/**
 * CSS のアニメーションの transform が g の transform 属性を上書きし、静止の形が崩れる部品
 */
const ANIMATED_PARTS = [
  "lumi-halo",
  "lumi-breath",
  "lumi-wing-l",
  "lumi-wing-r",
  "lumi-lantern",
  "lumi-head",
  "lumi-antenna-l",
  "lumi-antenna-r",
  "lumi-eye-l",
  "lumi-eye-r",
  "lumi-pupil",
  "lumi-arm-l",
  "lumi-arm-r",
]

const TUCKED_FEET_POSES = ["celebrate", "jump"]

const STILL_MAX_GZIP_BYTES = 2048

const MOTION_MAX_GZIP_BYTES = 4096

const css = readFileSync(LUMI_MOTION_CSS_PATH, "utf8")

const readLumiFile = (fileName: string): string => readFileSync(join(LUMI_DIR, fileName), "utf8")

const extractPose = (stillFileName: string): string => stillFileName.replace(/^lumi-/, "").replace(/\.svg$/, "")

const listGroupClasses = (svg: string): string[] =>
  [...svg.matchAll(/<g\b[^>]*\bclass="([^"]*)"/g)].flatMap(match => match[1].split(/\s+/))

const listTransformedGroupClasses = (svg: string): string[] =>
  [...svg.matchAll(/<g\b[^>]*>/g)]
    .map(match => match[0])
    .filter(tag => /\stransform="/.test(tag))
    .flatMap(tag => tag.match(/\bclass="([^"]*)"/)?.[1].split(/\s+/) ?? [])

const listIds = (svg: string): string[] => [...svg.matchAll(/\bid="([^"]+)"/g)].map(match => match[1])

const listReferences = (svg: string): string[] => [
  ...[...svg.matchAll(/url\(#([^)]+)\)/g)].map(match => match[1]),
  ...[...svg.matchAll(/\bhref="#([^"]+)"/g)].map(match => match[1]),
  ...[...svg.matchAll(/\baria-labelledby="([^"]+)"/g)].flatMap(match => match[1].split(/\s+/)),
]

const calculateFeetBottom = (svg: string): number => {
  const feet = svg.match(/<g class="lumi-feet"[^>]*>([\s\S]*?)<\/g>/)?.[1] ?? ""
  return Math.max(...[...feet.matchAll(/<ellipse\b[^>]*>/g)].map(match =>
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
  })

  describe.each(stillFileNames)("%s", (stillFileName) => {
    const pose = extractPose(stillFileName)
    const still = readLumiFile(stillFileName)
    const motion = readLumiFile(buildLumiMotionFileName(stillFileName))

    it("コミットした動く版が、静止画からその場で作った動く版と一致する（作り直し忘れが無い）", () => {
      expect(motion).toBe(buildLumiMotionSvg(still, css))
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

    it("動く部品の g に transform 属性が無い", () => {
      expect(listTransformedGroupClasses(still).filter(part => ANIMATED_PARTS.includes(part))).toEqual([])
    })

    it.each([["静止画", still], ["動く版", motion]])("%s の id はすべて lumi-{ポーズ}- で始まり、参照は同じファイルの id を指す", (_, svg) => {
      const ids = listIds(svg)

      expect(ids).toContain(`lumi-${pose}-title`)
      expect(ids.filter(id => !id.startsWith(`lumi-${pose}-`))).toEqual([])
      expect(listReferences(svg).filter(reference => !ids.includes(reference))).toEqual([])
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
