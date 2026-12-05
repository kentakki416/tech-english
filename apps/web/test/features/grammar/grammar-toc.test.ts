import {
  buildGrammarChapterEntryHref,
  buildGrammarSectionHref,
  buildGrammarSectionKey,
  buildGrammarTestHref,
  findGrammarSectionPosition,
  formatGrammarMinutes,
  formatGrammarSectionNumber,
  resolveAdjacentGrammarPages,
} from "@/features/grammar/grammar-toc"

import { buildGrammarCatalog } from "./catalog-fixture"

describe("grammar-toc", () => {
  const catalog = buildGrammarCatalog()

  describe("正常系", () => {
    it("節のキーの最初の . を / にした URL と、URL の 2 つの部分から作る節のキー", () => {
      expect(buildGrammarSectionHref("passive-voice.basics")).toBe("/grammar/passive-voice/basics")
      expect(buildGrammarTestHref("passive-voice")).toBe("/grammar/passive-voice/test")
      expect(buildGrammarSectionKey("passive-voice", "basics")).toBe("passive-voice.basics")
    })

    it("ほかの章へはその章の最初の節から入る", () => {
      const [firstChapter] = catalog.parts[0].chapters
      expect(buildGrammarChapterEntryHref(firstChapter)).toBe("/grammar/sentence-core/svo")
    })

    it("番号は章の番号と節の番号、所要時間は「約 N 分」", () => {
      expect(formatGrammarSectionNumber(6, 1)).toBe("6-1")
      expect(formatGrammarMinutes(9)).toBe("約 9 分")
    })

    it("2 つ目の章の節も、章と章の中の位置が分かる", () => {
      const position = findGrammarSectionPosition(catalog, "passive-voice.by-and-phrases")
      expect(position?.chapter.key).toBe("passive-voice")
      expect(position?.sectionIndex).toBe(2)
    })

    it("章の途中の節は前後とも節", () => {
      const position = findGrammarSectionPosition(catalog, "passive-voice.tenses-and-modals")
      expect(position && resolveAdjacentGrammarPages(position)).toEqual({
        next: { href: "/grammar/passive-voice/by-and-phrases", label: "6-3 by と決まった言い回し" },
        previous: { href: "/grammar/passive-voice/basics", label: "6-1 受動態の基本" },
      })
    })

    it("章の最後の節の次は章末テスト", () => {
      const position = findGrammarSectionPosition(catalog, "passive-voice.practice")
      expect(position && resolveAdjacentGrammarPages(position).next).toEqual({ href: "/grammar/passive-voice/test", label: "章末テスト" })
    })
  })

  describe("異常系", () => {
    it("章の最初の節に前は無く、前の章の最後の節にもつながない", () => {
      const position = findGrammarSectionPosition(catalog, "passive-voice.basics")
      expect(position && resolveAdjacentGrammarPages(position).previous).toBeNull()
    })

    it("節の無い章には入り口が無い", () => {
      const [firstChapter] = catalog.parts[0].chapters
      expect(buildGrammarChapterEntryHref({ ...firstChapter, sections: [] })).toBeNull()
    })

    it("目次に無い節は null", () => {
      expect(findGrammarSectionPosition(catalog, "passive-voice.unknown")).toBeNull()
      expect(findGrammarSectionPosition(catalog, "unknown.basics")).toBeNull()
    })
  })
})
