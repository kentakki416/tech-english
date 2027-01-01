import { findGrammarSectionPosition } from "@/features/grammar/grammar-toc"
import {
  resolveGrammarSectionReaction,
  resolveSectionCompleteActions,
  resolveSectionNextStep,
  resolveXpTotalAfterCompletion,
} from "@/features/grammar/section-complete"

import { buildGrammarCatalog } from "./catalog-fixture"
import { buildGrammarProgress } from "./progress-fixture"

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
  /**
   * 目次の受動態の章の、最後の節の位置を返す
   */
  const findLastPassivePosition = () => {
    const chapter = catalog.parts[0].chapters.find(candidate => candidate.key === "passive-voice")
    const lastSection = chapter?.sections.at(-1)
    const position = lastSection && findGrammarSectionPosition(catalog, lastSection.key)
    if (!position) throw new Error("fixture")
    return position
  }

  describe("正常系", () => {
    it("章の途中の節の次は次の節", () => {
      const position = findGrammarSectionPosition(catalog, "passive-voice.basics")
      if (!position) throw new Error("fixture")
      expect(resolveSectionNextStep(position, buildGrammarProgress({}))).toEqual({
        isGradedTest: false,
        link: { href: "/grammar/passive-voice/tenses-and-modals", label: "次の節へ" },
        nextUp: { label: `${position.chapter.number}-2 ${position.chapter.sections[1].title}`, minutes: 9 },
      })
    })

    it("章の最後の節の次は章末テスト", () => {
      expect(resolveSectionNextStep(findLastPassivePosition(), buildGrammarProgress({}))).toEqual({
        isGradedTest: false,
        link: { href: "/grammar/passive-voice/test", label: "章末テストへ" },
        nextUp: { label: "章末テスト", minutes: 10 },
      })
    })

    it("章末テストを採点済みなら、不合格でも最後の節の次は採点済みの章末テスト", () => {
      const progress = buildGrammarProgress({ tests: [{ chapter_key: "passive-voice", is_passed: false }] })
      expect(resolveSectionNextStep(findLastPassivePosition(), progress).isGradedTest).toBe(true)
    })
  })

  describe("異常系", () => {
    it("章の途中の節は、章末テストを採点済みでも、次を採点済みの章末テストにしない", () => {
      const position = findGrammarSectionPosition(catalog, "passive-voice.basics")
      if (!position) throw new Error("fixture")
      const progress = buildGrammarProgress({ tests: [{ chapter_key: "passive-voice" }] })
      expect(resolveSectionNextStep(position, progress).isGradedTest).toBe(false)
    })

    it("ほかの章の章末テストだけを採点済みなら、最後の節の次は未受験の章末テスト", () => {
      const progress = buildGrammarProgress({ tests: [{ chapter_key: "sentence-core" }] })
      expect(resolveSectionNextStep(findLastPassivePosition(), progress).isGradedTest).toBe(false)
    })
  })
})

describe("resolveSectionCompleteActions", () => {
  const next = { href: "/grammar/passive-voice/tenses-and-modals", label: "次の節へ" }
  const nextUp = { label: "1-2 時制と助動詞の付いた受動態", minutes: 9 }
  const test = { href: "/grammar/passive-voice/test", label: "章末テストへ" }
  const testUp = { label: "章末テスト", minutes: 10 }
  const board = { href: "/", label: "ボードに戻る", pageTransition: "board-return" }

  describe("正常系", () => {
    it("マスが埋まったら主要ボタンはボードに戻り、次の節は補助", () => {
      expect(resolveSectionCompleteActions({ hasCompletedTile: true, isNextGradedTest: false, next, nextUp })).toEqual({ nextUp, primary: board, secondary: [next] })
    })

    it("マスが埋まらなければ主要ボタンは次", () => {
      expect(resolveSectionCompleteActions({ hasCompletedTile: false, isNextGradedTest: false, next, nextUp })).toEqual({ nextUp, primary: next, secondary: [] })
    })

    it("マスが埋まって次が採点済みの章末テストなら、ボードに戻る 1 つだけにし、次の一言も出さない", () => {
      expect(resolveSectionCompleteActions({ hasCompletedTile: true, isNextGradedTest: true, next: test, nextUp: testUp })).toEqual({ nextUp: null, primary: board, secondary: [] })
    })

    it("未受験の章末テストは、マスが埋まったら補助に出し、次の一言にも出す", () => {
      expect(resolveSectionCompleteActions({ hasCompletedTile: true, isNextGradedTest: false, next: test, nextUp: testUp })).toEqual({ nextUp: testUp, primary: board, secondary: [test] })
    })
  })

  describe("異常系", () => {
    it("マスが埋まらなければ、次が採点済みの章末テストでも主要ボタンと次の一言は次のまま", () => {
      expect(resolveSectionCompleteActions({ hasCompletedTile: false, isNextGradedTest: true, next: test, nextUp: testUp })).toEqual({ nextUp: testUp, primary: test, secondary: [] })
    })
  })
})

describe("resolveXpTotalAfterCompletion", () => {
  describe("正常系", () => {
    it("描き直しの前は、開いたときの累計にこの完了の XP を足す", () => {
      expect(resolveXpTotalAfterCompletion({ earned: 10, latestTotal: 100, totalAtOpen: 100 })).toBe(110)
    })

    it("描き直しで取り直した累計（ほかの画面で得た XP を含む）があれば、それを使う", () => {
      expect(resolveXpTotalAfterCompletion({ earned: 10, latestTotal: 130, totalAtOpen: 100 })).toBe(130)
    })
  })

  describe("異常系", () => {
    it("開いたときの累計が取れていなければ、取り直した累計を使い、それも無ければ null", () => {
      expect(resolveXpTotalAfterCompletion({ earned: 10, latestTotal: 130, totalAtOpen: null })).toBe(130)
      expect(resolveXpTotalAfterCompletion({ earned: 10, latestTotal: null, totalAtOpen: null })).toBeNull()
    })
  })
})
