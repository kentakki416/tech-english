import type { GetGrammarCatalogResponse, GrammarChapter } from "@repo/api-schema"

import {
  buildGrammarChapterHref,
  buildGrammarExercisesHref,
  buildGrammarPartValues,
  buildGrammarSectionHref,
  buildGrammarSectionKey,
  buildGrammarSectionStateMap,
  buildGrammarTestHref,
  filterGrammarChapters,
  findGrammarChapter,
  findGrammarRetakeTestAfterAllChapters,
  findGrammarSectionPosition,
  findNextGrammarChapter,
  forTesting,
  formatGrammarCatalogCount,
  formatGrammarMinutes,
  formatGrammarSectionKindCounts,
  formatGrammarSectionNumber,
  formatGrammarTestBestScore,
  hasUnfinishedLockedGrammarChapter,
  parseGrammarChapterStateFilter,
  resolveAdjacentGrammarPages,
  resolveGrammarChapterPrimaryAction,
  resolveGrammarContinueButtonLabel,
  resolveGrammarContinueTarget,
  resolveGrammarStepAfterAllChapters,
} from "@/features/grammar/grammar-toc"

import { buildGrammarCatalog } from "./catalog-fixture"
import { buildGrammarProgress } from "./progress-fixture"

const { findFirstGrammarRetakeTest, formatGrammarChapterMinutes, summarizeGrammarChapterProgress } = forTesting

const ALL_PASSIVE_SECTIONS = ["passive-voice.basics", "passive-voice.tenses-and-modals", "passive-voice.by-and-phrases", "passive-voice.practice"]

const ALL_CORE_SECTIONS = ["sentence-core.svo", "sentence-core.svc", "sentence-core.svoo", "sentence-core.practice"]

/**
 * 目次から章（key）を探して返す。無ければ throw する
 */
const findChapter = (catalog: GetGrammarCatalogResponse, key: string): GrammarChapter => {
  const found = findGrammarChapter(catalog, key)
  if (!found) throw new Error(`目次に ${key} が無い`)
  return found.chapter
}

/**
 * 第 2 部（中級）に第 7 章を 1 つ足した目次
 */
const buildTwoPartCatalog = (): GetGrammarCatalogResponse => {
  const catalog = buildGrammarCatalog()
  const passive = findChapter(catalog, "passive-voice")
  return {
    parts: [
      ...catalog.parts,
      {
        chapters: [{ ...passive, key: "participles", number: 7, required_plan: "pro", sections: [], title: "後ろから説明する分詞" }],
        key: "intermediate",
        level: "intermediate",
        title: "中級編",
      },
    ],
  }
}

describe("grammar-toc", () => {
  const catalog = buildGrammarCatalog()

  describe("正常系", () => {
    it("節のキーの最初の . を / にした URL と、URL の 2 つの部分から作る節のキー", () => {
      expect(buildGrammarSectionHref("passive-voice.basics")).toBe("/grammar/passive-voice/basics")
      expect(buildGrammarTestHref("passive-voice")).toBe("/grammar/passive-voice/test")
      expect(buildGrammarSectionKey("passive-voice", "basics")).toBe("passive-voice.basics")
    })

    it("節の確認問題の区画を開く URL は、節の URL の # の先を区画の id にしたもの", () => {
      expect(buildGrammarExercisesHref("passive-voice.basics")).toBe("/grammar/passive-voice/basics#exercises")
    })

    it("章のトップは章のキーの URL（節の無い章でも同じ）", () => {
      expect(buildGrammarChapterHref("sentence-core")).toBe("/grammar/sentence-core")
    })

    it("番号は章の番号と節の番号、所要時間は「約 N 分」（間は改行しない空白）", () => {
      expect(formatGrammarSectionNumber(6, 1)).toBe("6-1")
      expect(formatGrammarMinutes(9)).toBe("約\u00a09\u00a0分")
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

    it("目次に無い節は null", () => {
      expect(findGrammarSectionPosition(catalog, "passive-voice.unknown")).toBeNull()
      expect(findGrammarSectionPosition(catalog, "unknown.basics")).toBeNull()
    })
  })
})

describe("grammar-toc（章の進み）", () => {
  const catalog = buildGrammarCatalog()
  const passive = findChapter(catalog, "passive-voice")

  describe("summarizeGrammarChapterProgress", () => {
    describe("正常系", () => {
      it("行が無ければ未着手で 0 / 4", () => {
        expect(summarizeGrammarChapterProgress(passive, buildGrammarProgress({}))).toEqual({ completedSectionCount: 0, isOnlyTestRemaining: false, sectionCount: 4, state: "not_started", test: null })
      })

      it("1 節だけ答えた（途中の行）なら途中で 0 / 4", () => {
        const summary = summarizeGrammarChapterProgress(passive, buildGrammarProgress({ started: ["passive-voice.basics"] }))
        expect(summary).toMatchObject({ completedSectionCount: 0, state: "in_progress" })
      })

      it("2 節完了なら途中で 2 / 4", () => {
        const summary = summarizeGrammarChapterProgress(passive, buildGrammarProgress({ completed: ALL_PASSIVE_SECTIONS.slice(0, 2) }))
        expect(summary).toMatchObject({ completedSectionCount: 2, state: "in_progress" })
      })

      it("全部の節が完了で章末テストが未受験なら、4 / 4 でも途中で章末テストが残る", () => {
        expect(summarizeGrammarChapterProgress(passive, buildGrammarProgress({ completed: ALL_PASSIVE_SECTIONS }))).toEqual({
          completedSectionCount: 4,
          isOnlyTestRemaining: true,
          sectionCount: 4,
          state: "in_progress",
          test: null,
        })
      })

      it("全部の節が完了で章末テストを採点したなら、不合格でも完了", () => {
        const progress = buildGrammarProgress({ completed: ALL_PASSIVE_SECTIONS, tests: [{ best_correct_count: 3, chapter_key: "passive-voice", is_passed: false }] })
        expect(summarizeGrammarChapterProgress(passive, progress)).toMatchObject({ isOnlyTestRemaining: false, state: "completed", test: { is_passed: false } })
      })

      it("全部の節が完了で章末テストに合格したなら完了", () => {
        const progress = buildGrammarProgress({ completed: ALL_PASSIVE_SECTIONS, tests: [{ chapter_key: "passive-voice", is_passed: true }] })
        expect(summarizeGrammarChapterProgress(passive, progress)).toMatchObject({ isOnlyTestRemaining: false, state: "completed", test: { is_passed: true } })
      })
    })

    describe("異常系", () => {
      it("章末テストだけ受けた章は途中", () => {
        expect(summarizeGrammarChapterProgress(passive, buildGrammarProgress({ tests: [{ chapter_key: "passive-voice" }] })).state).toBe("in_progress")
      })

      it("ほかの章の行と章末テストは数えない", () => {
        const progress = buildGrammarProgress({ completed: ALL_CORE_SECTIONS, tests: [{ chapter_key: "sentence-core" }] })
        expect(summarizeGrammarChapterProgress(passive, progress)).toEqual({ completedSectionCount: 0, isOnlyTestRemaining: false, sectionCount: 4, state: "not_started", test: null })
      })

      it("中身から消えた節の行は数えない", () => {
        const progress = buildGrammarProgress({ completed: [...ALL_PASSIVE_SECTIONS.slice(0, 3), "passive-voice.removed"] })
        expect(summarizeGrammarChapterProgress(passive, progress)).toMatchObject({ completedSectionCount: 3, state: "in_progress" })
      })

      it("節の無い章は、記録が無ければ未着手のまま（完了にせず、章末テストが残るともしない）", () => {
        expect(summarizeGrammarChapterProgress({ ...passive, sections: [] }, buildGrammarProgress({}))).toMatchObject({ isOnlyTestRemaining: false, state: "not_started" })
      })
    })
  })

  describe("buildGrammarSectionStateMap", () => {
    it("完了の時刻があれば完了、無ければ途中。行の無い節は入らない", () => {
      const states = buildGrammarSectionStateMap(buildGrammarProgress({ completed: ["passive-voice.basics"], started: ["passive-voice.tenses-and-modals"] }))
      expect(Object.fromEntries(states)).toEqual({ "passive-voice.basics": "completed", "passive-voice.tenses-and-modals": "in_progress" })
    })
  })

  describe("resolveGrammarContinueTarget", () => {
    describe("正常系", () => {
      it("何も始めていなければ第 1 章の最初の節（まだ始めていない）", () => {
        expect(resolveGrammarContinueTarget(catalog, buildGrammarProgress({}))).toEqual({
          chapterLabel: "第 1 章 文の骨組み",
          chapterNumber: 1,
          href: "/grammar/sentence-core/svo",
          isStarted: false,
          kind: "read",
          minutes: 9,
          sectionLabel: "1-1 主語と動詞",
        })
      })

      it("途中の章の最初の未完了の節（途中の行の節を含む）", () => {
        const progress = buildGrammarProgress({ completed: ["passive-voice.basics"], started: ["passive-voice.tenses-and-modals"] })
        expect(resolveGrammarContinueTarget(catalog, progress)).toMatchObject({ href: "/grammar/passive-voice/tenses-and-modals", isStarted: true, sectionLabel: "6-2 時制と助動詞" })
      })

      it("途中の章が 2 つなら本の順で前の章", () => {
        const progress = buildGrammarProgress({ completed: ["passive-voice.basics", "sentence-core.svo", "sentence-core.svc"] })
        expect(resolveGrammarContinueTarget(catalog, progress)?.href).toBe("/grammar/sentence-core/svoo")
      })

      it("始めた章が全部完了なら、まだ始めていない一番前の章の最初の節（始めた人として）", () => {
        const progress = buildGrammarProgress({ completed: ALL_CORE_SECTIONS, tests: [{ chapter_key: "sentence-core" }] })
        expect(resolveGrammarContinueTarget(catalog, progress)).toMatchObject({
          href: "/grammar/passive-voice/basics",
          isStarted: true,
        })
      })

      it("節を全部終えて章末テストをまだ受けていない章は、その章末テスト", () => {
        expect(resolveGrammarContinueTarget(catalog, buildGrammarProgress({ completed: ALL_CORE_SECTIONS }))).toEqual({
          chapterLabel: "第 1 章 文の骨組み",
          chapterNumber: 1,
          href: "/grammar/sentence-core/test",
          isStarted: true,
          kind: "test",
          minutes: 10,
          sectionLabel: "第 1 章 文の骨組み 章末テスト",
        })
      })

      it("章末テストを受けていない章が前にあれば、後ろの途中の章より先に出す（本の順）", () => {
        const progress = buildGrammarProgress({ completed: [...ALL_CORE_SECTIONS, "passive-voice.basics"] })
        expect(resolveGrammarContinueTarget(catalog, progress)?.href).toBe("/grammar/sentence-core/test")
      })

      it("章末テストを受けた章は、合格していなくても飛ばす（採点でマスが埋まるため）", () => {
        const progress = buildGrammarProgress({ completed: ALL_CORE_SECTIONS, tests: [{ chapter_key: "sentence-core", is_passed: false }] })
        expect(resolveGrammarContinueTarget(catalog, progress)?.href).toBe("/grammar/passive-voice/basics")
      })

      it("問題に鍵のかかった章は、途中でも飛ばして次の章の節を出す（ボードと同じ）", () => {
        const progress = buildGrammarProgress({ locked: ["sentence-core"], started: ["sentence-core.svo"] })
        expect(resolveGrammarContinueTarget(catalog, progress)?.href).toBe("/grammar/passive-voice/basics")
      })
    })

    describe("異常系", () => {
      it("鍵のかかっていない章を全部終えて、残りが鍵の章だけなら null", () => {
        const progress = buildGrammarProgress({ completed: ALL_CORE_SECTIONS, locked: ["passive-voice"], tests: [{ chapter_key: "sentence-core" }] })
        expect(resolveGrammarContinueTarget(catalog, progress)).toBeNull()
      })

      it("全部の章の節と章末テストを終えたら null", () => {
        const progress = buildGrammarProgress({
          completed: [...ALL_CORE_SECTIONS, ...ALL_PASSIVE_SECTIONS],
          tests: [{ chapter_key: "sentence-core" }, { chapter_key: "passive-voice" }],
        })
        expect(resolveGrammarContinueTarget(catalog, progress)).toBeNull()
      })

      it("章末テストだけ受けた章は途中として、その章の最初の節", () => {
        expect(resolveGrammarContinueTarget(catalog, buildGrammarProgress({ tests: [{ chapter_key: "passive-voice" }] }))?.href).toBe("/grammar/passive-voice/basics")
      })

      it("章が無い目次は null", () => {
        expect(resolveGrammarContinueTarget({ parts: [] }, buildGrammarProgress({}))).toBeNull()
      })
    })
  })

  describe("resolveGrammarContinueButtonLabel", () => {
    it("節は始めたかどうか、章末テストは受けると書く", () => {
      const target = resolveGrammarContinueTarget(catalog, buildGrammarProgress({}))
      if (!target) throw new Error("続きからの行き先が無い")
      expect(resolveGrammarContinueButtonLabel(target)).toBe("第 1 章から始める")
      expect(resolveGrammarContinueButtonLabel({ ...target, isStarted: true })).toBe("続きから読む")
      expect(resolveGrammarContinueButtonLabel({ ...target, kind: "test" })).toBe("章末テストを受ける")
    })
  })

  describe("parseGrammarChapterStateFilter", () => {
    it("状態の名前はそのまま", () => {
      expect(parseGrammarChapterStateFilter("completed")).toBe("completed")
      expect(parseGrammarChapterStateFilter("in_progress")).toBe("in_progress")
      expect(parseGrammarChapterStateFilter("not_started")).toBe("not_started")
    })

    it("知らない値・空・未指定は「すべて」", () => {
      for (const value of ["done", "", "all", null, undefined]) expect(parseGrammarChapterStateFilter(value)).toBe("all")
    })
  })

  describe("filterGrammarChapters", () => {
    const chapters = [{ state: "not_started" }, { state: "in_progress" }, { state: "completed" }, { state: "in_progress" }] as const

    it("「すべて」は全部、状態を選べばその状態だけ", () => {
      expect(filterGrammarChapters(chapters, "all")).toHaveLength(4)
      expect(filterGrammarChapters(chapters, "in_progress")).toEqual([{ state: "in_progress" }, { state: "in_progress" }])
    })

    it("該当が無ければ空", () => {
      expect(filterGrammarChapters(chapters.slice(0, 2), "completed")).toEqual([])
    })
  })

  describe("resolveGrammarChapterPrimaryAction", () => {
    describe("正常系", () => {
      it("未着手は「始める」で最初の節へ", () => {
        expect(resolveGrammarChapterPrimaryAction(passive, buildGrammarProgress({}))).toEqual({
          caption: "6-1 受動態の基本・約\u00a09\u00a0分",
          href: "/grammar/passive-voice/basics",
          label: "始める",
        })
      })

      it("途中は「続きから 6-2」で最初の未完了の節へ", () => {
        expect(resolveGrammarChapterPrimaryAction(passive, buildGrammarProgress({ completed: ["passive-voice.basics"] }))).toMatchObject({
          href: "/grammar/passive-voice/tenses-and-modals",
          label: "続きから 6-2",
        })
      })

      it("全部の節が完了で章末テストを受けていなければ「章末テストを受ける」", () => {
        expect(resolveGrammarChapterPrimaryAction(passive, buildGrammarProgress({ completed: ALL_PASSIVE_SECTIONS }))).toEqual({
          caption: "章末テスト：受動態・9 問・約\u00a010\u00a0分",
          href: "/grammar/passive-voice/test",
          label: "章末テストを受ける",
        })
      })

      it("全部の節が完了で章末テストに合格していれば「もう一度読む」で最初の節へ", () => {
        const progress = buildGrammarProgress({ completed: ALL_PASSIVE_SECTIONS, tests: [{ chapter_key: "passive-voice" }] })
        expect(resolveGrammarChapterPrimaryAction(passive, progress)).toMatchObject({ href: "/grammar/passive-voice/basics", label: "もう一度読む" })
      })

      it("全部の節が完了で章末テストが不合格なら「章末テストを受け直す」で章末テストへ。下の行は最高点と所要時間", () => {
        const progress = buildGrammarProgress({ completed: ALL_PASSIVE_SECTIONS, tests: [{ best_correct_count: 3, chapter_key: "passive-voice", is_passed: false }] })
        expect(resolveGrammarChapterPrimaryAction(passive, progress)).toEqual({
          caption: "章末テスト 最高 3 / 9（約\u00a010\u00a0分）",
          href: "/grammar/passive-voice/test",
          label: "章末テストを受け直す",
        })
      })
    })

    describe("異常系", () => {
      it("章末テストだけ受けた章は途中として、最初の節から続ける", () => {
        expect(resolveGrammarChapterPrimaryAction(passive, buildGrammarProgress({ tests: [{ chapter_key: "passive-voice" }] }))).toMatchObject({
          href: "/grammar/passive-voice/basics",
          label: "続きから 6-1",
        })
      })

      it("節の無い章は章末テストへ", () => {
        expect(resolveGrammarChapterPrimaryAction({ ...passive, sections: [] }, buildGrammarProgress({})).href).toBe("/grammar/passive-voice/test")
      })
    })
  })

  describe("findFirstGrammarRetakeTest", () => {
    const allSections = [...ALL_CORE_SECTIONS, ...ALL_PASSIVE_SECTIONS]

    describe("正常系", () => {
      it("合格の印がまだの章が 2 つなら、番号の小さい章の章末テスト（最高点の分母は採点したときの問題の数）", () => {
        const progress = buildGrammarProgress({
          completed: allSections,
          tests: [
            { best_correct_count: 5, chapter_key: "passive-voice", is_passed: false },
            { best_correct_count: 3, chapter_key: "sentence-core", exercise_count: 8, is_passed: false },
          ],
        })
        expect(findFirstGrammarRetakeTest(catalog, progress)).toEqual({
          bestScore: "最高 3 / 8",
          chapterLabel: "第 1 章 文の骨組み",
          chapterNumber: 1,
          href: "/grammar/sentence-core/test",
          minutes: 10,
        })
      })

      it("合格した章は飛ばす", () => {
        const progress = buildGrammarProgress({
          completed: allSections,
          tests: [{ chapter_key: "sentence-core" }, { best_correct_count: 3, chapter_key: "passive-voice", is_passed: false }],
        })
        expect(findFirstGrammarRetakeTest(catalog, progress)).toMatchObject({ chapterNumber: 6, href: "/grammar/passive-voice/test" })
      })
    })

    describe("異常系", () => {
      it("全部の章に合格していれば null", () => {
        const progress = buildGrammarProgress({ completed: allSections, tests: [{ chapter_key: "sentence-core" }, { chapter_key: "passive-voice" }] })
        expect(findFirstGrammarRetakeTest(catalog, progress)).toBeNull()
      })

      it("章末テストだけ受けて節が残る章（途中）は、不合格でも受け直しにしない（道の先を主にする）", () => {
        const progress = buildGrammarProgress({ tests: [{ best_correct_count: 3, chapter_key: "sentence-core", is_passed: false }] })
        expect(findFirstGrammarRetakeTest(catalog, progress)).toBeNull()
      })
    })
  })

  describe("findGrammarRetakeTestAfterAllChapters", () => {
    it("見える章をすべて終えていれば、合格の印がまだの章の章末テスト", () => {
      const progress = buildGrammarProgress({
        completed: [...ALL_CORE_SECTIONS, ...ALL_PASSIVE_SECTIONS],
        tests: [{ chapter_key: "sentence-core" }, { best_correct_count: 3, chapter_key: "passive-voice", is_passed: false }],
      })
      expect(findGrammarRetakeTestAfterAllChapters(catalog, progress)).toMatchObject({ href: "/grammar/passive-voice/test" })
    })

    it("「続きから」の行き先が残っていれば、合格の印がまだの章があっても null（道の先を主にする）", () => {
      const progress = buildGrammarProgress({ completed: ALL_CORE_SECTIONS, tests: [{ best_correct_count: 3, chapter_key: "sentence-core", is_passed: false }] })
      expect(findFirstGrammarRetakeTest(catalog, progress)).toMatchObject({ href: "/grammar/sentence-core/test" })
      expect(findGrammarRetakeTestAfterAllChapters(catalog, progress)).toBeNull()
    })
  })

  describe("hasUnfinishedLockedGrammarChapter", () => {
    describe("正常系", () => {
      it.each([
        ["始めていない", buildGrammarProgress({ locked: ["passive-voice"] })],
        ["節が残る", buildGrammarProgress({ completed: ALL_PASSIVE_SECTIONS.slice(0, 2), locked: ["passive-voice"] })],
        ["章末テストが未受験", buildGrammarProgress({ completed: ALL_PASSIVE_SECTIONS, locked: ["passive-voice"] })],
        ["章末テストが不合格", buildGrammarProgress({ completed: ALL_PASSIVE_SECTIONS, locked: ["passive-voice"], tests: [{ chapter_key: "passive-voice", is_passed: false }] })],
      ])("鍵の章が%sなら true", (_label, progress) => {
        expect(hasUnfinishedLockedGrammarChapter(catalog, progress)).toBe(true)
      })
    })

    describe("異常系", () => {
      it("鍵の章が無ければ false", () => {
        expect(hasUnfinishedLockedGrammarChapter(catalog, buildGrammarProgress({}))).toBe(false)
      })

      it("Pro の間に鍵の章の節を全部終えて章末テストに合格していれば、Free に戻っても false", () => {
        const progress = buildGrammarProgress({ completed: ALL_PASSIVE_SECTIONS, locked: ["passive-voice"], tests: [{ chapter_key: "passive-voice" }] })
        expect(hasUnfinishedLockedGrammarChapter(catalog, progress)).toBe(false)
      })
    })
  })

  describe("resolveGrammarStepAfterAllChapters", () => {
    it("合格の印がまだの章があれば、その章末テストを受け直す", () => {
      const retakeTest = { bestScore: "最高 3 / 9", chapterLabel: "第 6 章 受動態", chapterNumber: 6, href: "/grammar/passive-voice/test", minutes: 10 }
      expect(resolveGrammarStepAfterAllChapters(retakeTest, true)).toEqual({
        caption: "合格の印がまだです（最高 3 / 9、約\u00a010\u00a0分）",
        href: "/grammar/passive-voice/test",
        label: "章末テストを受け直す",
        title: "第 6 章 受動態 章末テスト",
      })
    })

    it("すべて合格なら、次の章を待つ間に読む記事を選ぶ", () => {
      expect(resolveGrammarStepAfterAllChapters(null, false)).toEqual({
        caption: "それまでは、読みたい記事を選んで読みましょう",
        href: "/passages",
        label: "読みたい記事を選ぶ",
        title: "次の章を準備しています",
      })
    })

    it("すべて合格で、問題に鍵のかかった章が残っていれば、次の章を準備しているとは言わず、残りの章の問題は Pro で解けると伝える", () => {
      expect(resolveGrammarStepAfterAllChapters(null, true)).toEqual({
        caption: "解説はどの章も読めます。読解の記事も選んで読めます",
        href: "/passages",
        label: "読みたい記事を選ぶ",
        title: "残りの章の問題は Pro で解けます",
      })
    })
  })

  describe("findGrammarChapter・findNextGrammarChapter", () => {
    const twoPartCatalog = buildTwoPartCatalog()

    it("章と、その章の部のレベル", () => {
      expect(findGrammarChapter(twoPartCatalog, "participles")).toMatchObject({ chapter: { number: 7 }, level: "intermediate" })
    })

    it("次の章は本の順で、部をまたぐ", () => {
      expect(findNextGrammarChapter(twoPartCatalog, "sentence-core")?.key).toBe("passive-voice")
      expect(findNextGrammarChapter(twoPartCatalog, "passive-voice")?.key).toBe("participles")
    })

    it("最後の章と目次に無い章は null", () => {
      expect(findNextGrammarChapter(twoPartCatalog, "participles")).toBeNull()
      expect(findNextGrammarChapter(twoPartCatalog, "unknown")).toBeNull()
      expect(findGrammarChapter(twoPartCatalog, "unknown")).toBeNull()
    })
  })

  describe("buildGrammarPartValues", () => {
    it("章ごとのカードの値を部ごとに並べ、章の無い部は出さない", () => {
      const twoPartCatalog = buildTwoPartCatalog()
      const emptyPart: GetGrammarCatalogResponse["parts"][number] = { chapters: [], key: "advanced", level: "intermediate", title: "上級編" }
      const parts = buildGrammarPartValues({ parts: [...twoPartCatalog.parts, emptyPart] }, buildGrammarProgress({
        completed: ALL_PASSIVE_SECTIONS,
        tests: [{ chapter_key: "passive-voice" }],
      }))
      expect(parts.map(part => part.key)).toEqual(["basics", "intermediate"])
      expect(parts[0].chapters[1]).toEqual({
        completedSectionCount: 4,
        description: "受動態の説明",
        href: "/grammar/passive-voice",
        isLocked: false,
        isOnlyTestRemaining: false,
        isTestPassed: true,
        key: "passive-voice",
        kindCounts: "読む節 3 / 解く節 1",
        level: "basic",
        minutesText: "約 36 分 + テスト 10 分",
        number: 6,
        retakeTest: null,
        sectionCount: 4,
        state: "completed",
        title: "受動態",
        topSources: [],
      })
      expect(parts[1].chapters[0]).toMatchObject({ isLocked: false, level: "intermediate", state: "not_started" })
    })

    it("api が鍵の章として返した章だけ、カードを鍵にする（章の required_plan では決めない）", () => {
      const parts = buildGrammarPartValues(buildTwoPartCatalog(), buildGrammarProgress({ locked: ["participles"] }))
      expect(parts.flatMap(part => part.chapters).filter(chapter => chapter.isLocked).map(chapter => chapter.key)).toEqual(["participles"])
    })

    it("章末テストが不合格の完了の章は、カードに最高点と受け直しの行き先を持つ。章末テストだけ受けた途中の章は持たない", () => {
      const chapters = buildGrammarPartValues(catalog, buildGrammarProgress({
        completed: ALL_PASSIVE_SECTIONS,
        tests: [
          { best_correct_count: 3, chapter_key: "passive-voice", is_passed: false },
          { best_correct_count: 2, chapter_key: "sentence-core", is_passed: false },
        ],
      })).flatMap(part => part.chapters)
      expect(chapters.find(chapter => chapter.key === "passive-voice")).toMatchObject({
        isTestPassed: false,
        retakeTest: { bestScore: "最高 3 / 9", href: "/grammar/passive-voice/test" },
        state: "completed",
      })
      expect(chapters.find(chapter => chapter.key === "sentence-core")).toMatchObject({ retakeTest: null, state: "in_progress" })
    })

    it("節を全部終えて章末テストが未受験の章は、絞り込みの「完了」に出ず「途中」に出る", () => {
      const chapters = buildGrammarPartValues(catalog, buildGrammarProgress({ completed: ALL_PASSIVE_SECTIONS })).flatMap(part => part.chapters)
      expect(chapters.find(chapter => chapter.key === "passive-voice")).toMatchObject({ completedSectionCount: 4, isOnlyTestRemaining: true, state: "in_progress" })
      expect(filterGrammarChapters(chapters, "completed")).toEqual([])
      expect(filterGrammarChapters(chapters, "in_progress").map(chapter => chapter.key)).toEqual(["passive-voice"])
    })
  })

  describe("文言", () => {
    it("所要時間・節の種類の数（長い名前と短い名前）・目次の件数", () => {
      expect(formatGrammarChapterMinutes(passive)).toBe("約 36 分 + テスト 10 分")
      expect(formatGrammarSectionKindCounts(passive, "long")).toBe("読む節 3 / 解く節 1")
      expect(formatGrammarSectionKindCounts(passive, "short")).toBe("読む 3 / 解く 1")
      expect(formatGrammarCatalogCount(catalog)).toBe("全 2 章、節 8")
    })

    it("章末テストの最高点の分母は採点したときの問題の数。最高点が無ければ null", () => {
      const [test] = buildGrammarProgress({ tests: [{ best_correct_count: 3, chapter_key: "passive-voice", exercise_count: 8 }] }).tests
      expect(formatGrammarTestBestScore(test)).toBe("最高 3 / 8")
      expect(formatGrammarTestBestScore({ ...test, best_correct_count: null })).toBeNull()
    })
  })
})
