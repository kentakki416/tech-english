import { readFileSync } from "node:fs"
import { resolve } from "node:path"

import { buildUnicodeRange, RUBIK_SUBSET_TEXT } from "../../../scripts/rubik-subset/rubik-subset-text"

const ROOT_LAYOUT_PATH = resolve(import.meta.dirname, "../../../src/app/layout.tsx")

describe("buildUnicodeRange", () => {
  describe("正常系", () => {
    it("続く符号位置を 1 つの範囲にまとめ、離れた符号位置は分けて昇順に並べる", () => {
      expect(buildUnicodeRange("×cab·")).toBe("U+0061-0063, U+00B7, U+00D7")
    })

    it("同じ文字が何度あっても 1 つに数える", () => {
      expect(buildUnicodeRange("aaa")).toBe("U+0061")
    })

    it("切り出す字は ASCII の表示できる文字と欧文の約物の範囲になる", () => {
      expect(buildUnicodeRange(RUBIK_SUBSET_TEXT)).toBe(
        "U+0020-007E, U+00B7, U+00D7, U+2013-2014, U+2018-2019, U+201C-201D, U+2022, U+2026, U+2039-203A, U+2212",
      )
    })
  })
})

describe("ルートの layout の Rubik", () => {
  describe("正常系", () => {
    it("unicode-range が切り出す字の範囲と同じ", () => {
      const layoutSource = readFileSync(ROOT_LAYOUT_PATH, "utf8")
      const unicodeRange = layoutSource.match(/prop: "unicode-range", value: "([^"]+)"/)?.[1]
      expect(unicodeRange).toBe(buildUnicodeRange(RUBIK_SUBSET_TEXT))
    })
  })
})
