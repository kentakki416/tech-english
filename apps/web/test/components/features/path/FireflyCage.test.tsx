import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import { gzipSync } from "node:zlib"

import { render } from "@testing-library/react"
import { renderToStaticMarkup } from "react-dom/server"

import { FireflyCage, type FireflyCageState } from "@/components/features/path/FireflyCage"

const MAX_GZIP_BYTES = 6144

const GLOBALS_CSS_PATH = resolve(import.meta.dirname, "../../../../src/app/globals.css")

/**
 * root の中の要素が持つ id を並べる
 */
const listIds = (root: Element): string[] => [...root.querySelectorAll("[id]")].map(element => element.id)

/**
 * root の中の要素の fill・stroke・filter が url(#…) で指す id を並べる
 */
const listReferences = (root: Element): string[] =>
  [...root.querySelectorAll("*")]
    .flatMap(element => ["fill", "stroke", "filter"].map(name => element.getAttribute(name) ?? ""))
    .flatMap(value => [...value.matchAll(/url\(#([^)]+)\)/g)].map(match => match[1]))

describe("FireflyCage", () => {
  describe("正常系", () => {
    it("svg の中の参照はすべて同じ svg の id を指す", () => {
      const { container } = render(<FireflyCage state="closed" />)

      const svg = container.querySelector("svg") as SVGSVGElement
      const ids = listIds(svg)
      expect(listReferences(svg).length).toBeGreaterThan(0)
      expect(listReferences(svg).filter(reference => !ids.includes(reference))).toEqual([])
    })

    it("同じ画面に 2 つ置いても id がぶつからない", () => {
      const { container } = render(
        <>
          <FireflyCage state="closed" />
          <FireflyCage state="open" />
        </>,
      )

      const ids = listIds(container)
      expect(ids.length).toBe(14)
      expect(new Set(ids).size).toBe(ids.length)
    })

    it.each<[FireflyCageState, string]>([
      ["closed", "firefly-cage"],
      ["opening", "firefly-cage is-opening"],
      ["open", "firefly-cage is-open"],
    ])("%s のときルートの class は %s", (state, expected) => {
      const { container } = render(<FireflyCage state={state} />)

      expect(container.querySelector("svg")?.getAttribute("class")?.replace(/\s+/g, " ").trim()).toBe(expected)
    })

    it("骨は 10 本で、左右対称に外ほど大きく ±34° まで開く", () => {
      const { container } = render(<FireflyCage state="closed" />)

      const angles = [...container.querySelectorAll<SVGPathElement>(".cage-bar")].map(bar => Number.parseFloat(bar.style.getPropertyValue("--open")))
      expect(angles.sort((a, b) => a - b)).toEqual([-34, -27.5, -20.1, -10.5, -6.8, 6.8, 10.5, 20.1, 27.5, 34])
    })

    it("部品が読む色（var(--cage-*)）はすべて globals.css で決めてある", () => {
      const { container } = render(<FireflyCage state="closed" />)

      const usedColorNames = [...new Set([...container.innerHTML.matchAll(/var\(--(cage-[a-z0-9-]+)\)/g)].map(match => match[1]))]
      const declaredColorNames = [...readFileSync(GLOBALS_CSS_PATH, "utf8").matchAll(/--(cage-[a-z0-9-]+):/g)].map(match => match[1])
      expect(usedColorNames.length).toBeGreaterThan(0)
      expect(usedColorNames.filter(name => !declaredColorNames.includes(name))).toEqual([])
    })

    it("使う側が籠を探す data-firefly-cage を持つ", () => {
      const { container } = render(<FireflyCage state="closed" />)

      expect(container.querySelector("svg[data-firefly-cage]")).not.toBeNull()
    })

    it("読み上げから外れる", () => {
      const { container } = render(<FireflyCage state="closed" />)

      expect(container.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true")
    })

    it("描いた svg は gzip 後 6KB 以下", () => {
      expect(gzipSync(renderToStaticMarkup(<FireflyCage state="closed" />)).length).toBeLessThanOrEqual(MAX_GZIP_BYTES)
    })
  })
})
