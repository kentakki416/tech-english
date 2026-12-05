import { findGrammarSectionPosition } from "@/features/grammar/grammar-toc"
import {
  describeNextUp,
  resolveGrammarSectionReaction,
  resolveSectionCompleteActions,
  resolveSectionNextStep,
} from "@/features/grammar/section-complete"

import { buildGrammarCatalog } from "./catalog-fixture"

const BASE = { exerciseCount: 4, isFirstCompletion: true, sectionLabel: "6-1" }

describe("resolveGrammarSectionReaction", () => {
  describe("正常系", () => {
    it("1 回目の正解の割合でルミの反応と一言を替える（全問・半分ちょうど・半分未満）", () => {
      expect(resolveGrammarSectionReaction({ ...BASE, firstCorrectCount: 4 })).toMatchObject({ heading: "6-1 を完了しました", message: "1 回目で全問正解です", motion: "celebrate" })
      expect(resolveGrammarSectionReaction({ ...BASE, firstCorrectCount: 2 })).toMatchObject({ message: "よく身に付いています", motion: "cheer" })
      expect(resolveGrammarSectionReaction({ ...BASE, firstCorrectCount: 1 })).toMatchObject({ message: "解説をもう一度読んでおきましょう", motion: "encourage" })
    })

    it("もう一度完了したときは見出しで完了済みを伝える", () => {
      expect(resolveGrammarSectionReaction({ ...BASE, firstCorrectCount: 4, isFirstCompletion: false }).heading).toBe("この節はもう完了しています")
    })
  })

  describe("異常系", () => {
    it("1 回目の正解が 0 問なら励ます", () => {
      expect(resolveGrammarSectionReaction({ ...BASE, firstCorrectCount: 0 }).motion).toBe("encourage")
    })
  })
})

describe("resolveSectionNextStep", () => {
  const catalog = buildGrammarCatalog()

  describe("正常系", () => {
    it("章の途中の節の次は次の節", () => {
      const position = findGrammarSectionPosition(catalog, "passive-voice.basics")
      if (!position) throw new Error("fixture")
      expect(resolveSectionNextStep(position)).toEqual({
        link: { href: "/grammar/passive-voice/tenses-and-modals", label: "次の節へ" },
        nextUp: { label: `${position.chapter.number}-2 ${position.chapter.sections[1].title}`, minutes: 9 },
      })
    })

    it("章の最後の節の次は章末テスト", () => {
      const chapter = catalog.parts[0].chapters.find(candidate => candidate.key === "passive-voice")
      const lastSection = chapter?.sections.at(-1)
      const position = lastSection && findGrammarSectionPosition(catalog, lastSection.key)
      if (!position) throw new Error("fixture")
      expect(resolveSectionNextStep(position)).toEqual({
        link: { href: "/grammar/passive-voice/test", label: "章末テストへ" },
        nextUp: { label: "章末テスト", minutes: 10 },
      })
    })
  })
})

describe("describeNextUp", () => {
  describe("正常系", () => {
    it("次の名前と所要時間", () => {
      expect(describeNextUp({ label: "6-3 手順と条件", minutes: 8 })).toBe("次は 6-3 手順と条件（約 8 分）")
    })
  })
})

describe("resolveSectionCompleteActions", () => {
  const next = { href: "/grammar/passive-voice/tenses-and-modals", label: "次の節へ" }

  describe("正常系", () => {
    it("マスが埋まったら主要ボタンはボードに戻り、次の節は補助", () => {
      expect(resolveSectionCompleteActions({ hasCompletedTile: true, next })).toEqual({ primary: { href: "/", label: "ボードに戻る" }, secondary: [next] })
    })

    it("マスが埋まらなければ主要ボタンは次", () => {
      expect(resolveSectionCompleteActions({ hasCompletedTile: false, next })).toEqual({ primary: next, secondary: [] })
    })
  })
})
