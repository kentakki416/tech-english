import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { gzipSync } from "node:zlib"

import { render, screen } from "@testing-library/react"

import { EmptyStateLumi, Lumi, type LumiPose } from "@/components/ui/Lumi"

/**
 * LumiPose にポーズを足したとき、ここに足し忘れると型エラーになる
 */
const POSES = Object.keys({ idle: true, read: true, think: true } satisfies Record<LumiPose, true>) as LumiPose[]

const PUBLIC_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../public")

const readPublicFile = (src: string): string => fs.readFileSync(path.join(PUBLIC_DIR, src), "utf8")

const findSvgIds = (svg: string): string[] => [...svg.matchAll(/\bid="([^"]+)"/g)].map(match => match[1])

const findSvgReferences = (svg: string): string[] => [
  ...[...svg.matchAll(/url\(#([^)]+)\)/g)].map(match => match[1]),
  ...[...svg.matchAll(/\bhref="#([^"]+)"/g)].map(match => match[1]),
  ...[...svg.matchAll(/\baria-labelledby="([^"]+)"/g)].flatMap(match => match[1].split(/\s+/)),
]

/**
 * jsdom は Tailwind の CSS を当てないので、reduced motion で止まるかは動きのクラスが motion-safe: の変種かどうかで確かめる
 */
const findAnimationClasses = (element: HTMLElement): string[] => [...element.classList].filter(token => token.includes("animate-"))

describe("Lumi", () => {
  describe("正常系", () => {
    it("alt を渡さなければ、飾りとして読み上げから外れる", () => {
      render(<Lumi pose="read" size={120} />)

      expect(screen.queryByRole("img")).toBeNull()
      expect(screen.getByRole("presentation").getAttribute("alt")).toBe("")
    })

    it("alt を渡すと、その名前の画像として読み上げる", () => {
      render(<Lumi alt="本を読むルミ" pose="read" size={120} />)

      expect(screen.getByRole("img", { name: "本を読むルミ" })).toBeTruthy()
    })

    it.each(POSES)("%s は lumi-{ポーズ}.svg を指し、SVG の id はすべて lumi-{ポーズ}- で始まる", (pose) => {
      render(<Lumi pose={pose} size={120} />)

      const src = screen.getByRole("presentation").getAttribute("src") ?? ""
      expect(src).toBe(`/characters/lumi/lumi-${pose}.svg`)
      const ids = findSvgIds(readPublicFile(src))
      expect(ids).toContain(`lumi-${pose}-title`)
      expect(ids.filter(id => !id.startsWith(`lumi-${pose}-`))).toEqual([])
    })

    it.each(POSES)("%s の SVG の中の参照（url(#…)・href・aria-labelledby）は、すべて同じ SVG の中の id を指す", (pose) => {
      render(<Lumi pose={pose} size={120} />)

      const svg = readPublicFile(screen.getByRole("presentation").getAttribute("src") ?? "")
      const references = findSvgReferences(svg)
      expect(references.length).toBeGreaterThan(0)
      expect(references.filter(reference => !findSvgIds(svg).includes(reference))).toEqual([])
    })

    it.each(POSES)("%s の SVG は gzip 後 3KB 以下", (pose) => {
      render(<Lumi pose={pose} size={120} />)

      const src = screen.getByRole("presentation").getAttribute("src") ?? ""
      expect(gzipSync(readPublicFile(src)).length).toBeLessThanOrEqual(3072)
    })

    it("isEager でなければ遅れて読み込み、読み込む前から大きさの分の場所を取る", () => {
      render(<Lumi pose="idle" size={96} />)

      const image = screen.getByRole("presentation")
      expect(image.getAttribute("loading")).toBe("lazy")
      expect([image.getAttribute("width"), image.getAttribute("height")]).toEqual(["96", "96"])
    })

    it("isEager のときは遅らせずに読み込む", () => {
      render(<Lumi isEager pose="idle" size={96} />)

      expect(screen.getByRole("presentation").getAttribute("loading")).toBe("eager")
    })

    it("空の状態のルミは、遅らせずに読み込み、飾りとして読み上げから外れる", () => {
      render(<EmptyStateLumi pose="think" />)

      const image = screen.getByRole("presentation")
      expect(image.getAttribute("src")).toBe("/characters/lumi/lumi-think.svg")
      expect(image.getAttribute("loading")).toBe("eager")
    })

    it("isFloating の揺れは motion-safe: の変種にだけ付け、reduced motion では動かさない", () => {
      render(<Lumi isFloating pose="idle" size={96} />)

      const animations = findAnimationClasses(screen.getByRole("presentation"))
      expect(animations.length).toBeGreaterThan(0)
      expect(animations.filter(token => !token.startsWith("motion-safe:"))).toEqual([])
    })

    it("isFloating でなければ動かさない", () => {
      render(<Lumi pose="idle" size={96} />)

      expect(findAnimationClasses(screen.getByRole("presentation"))).toEqual([])
    })
  })
})
