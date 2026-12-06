import type { CompletedPathTile, GrammarPublicExercise, LearningActivityRewards } from "@repo/api-schema"

import {
  buildTestSubmitAnswers,
  canSubmitGrammarTest,
  clampTestIndex,
  countAnsweredTestExercises,
  describeLastTestSubmission,
  describeNextChapterUp,
  describeTestAnsweredCount,
  describeTestSubmitBlocker,
  findFirstUnansweredIndex,
  formatTestRate,
  formatTestScore,
  forTesting,
  isGrammarTestProgressFresh,
  isNewGrammarTestBest,
  resolveGrammarTestReaction,
  resolveTestResultActions,
  updateTestAnswer,
} from "@/features/grammar/test-flow"

const { GRAMMAR_TEST_PROGRESS_TTL_MS } = forTesting

const KEYS = ["a", "b", "c"]

const BASE = { context_ja: null, hint_ja: null, prompt_ja: "問い", source: "docs" as const }

const EXERCISES: GrammarPublicExercise[] = [
  { ...BASE, choices: ["w", "x", "y", "z"], key: "a", sentence: "____", type: "choice" },
  { ...BASE, key: "b", tokens: ["The", "cache", "cleared"], type: "reorder" },
  { ...BASE, key: "c", sentence: "____", type: "fill_blank" },
]

const choice = (index: number) => ({ choice_index: index, type: "choice" as const })

const CHAPTER = { number: 6, title: "受動態" }

const UNIT_TILE: CompletedPathTile = { is_unit_completed: true, key: "passive-voice.test", title: "章末テスト：受動態", unit_title: "受動態" }

const rewardsWith = (completedTiles: CompletedPathTile[]): LearningActivityRewards => ({
  path: { completed_tiles: completedTiles },
  streak: { current: 3, is_first_of_day: false },
  xp: { breakdown: [], earned: 0 },
})

const NEXT_CHAPTER = { href: "/grammar/participles", label: "次の章へ" }

describe("test-flow", () => {
  describe("正常系", () => {
    it("全問そろうと採点でき、採点できない理由は出ない", () => {
      const answers = { a: choice(0), b: choice(1), c: choice(2) }
      expect(canSubmitGrammarTest(KEYS, answers)).toBe(true)
      expect(describeTestSubmitBlocker(KEYS, answers)).toBeNull()
      expect(findFirstUnansweredIndex(KEYS, answers)).toBeNull()
    })

    it("送る答えは答えた順ではなく問題の順に並ぶ", () => {
      expect(buildTestSubmitAnswers(KEYS, { b: choice(1), a: choice(0), c: choice(2) }).map(item => item.exercise_key)).toEqual(KEYS)
    })

    it("答えを足す・替える・消す（null）", () => {
      const answered = updateTestAnswer({ a: choice(0) }, "b", choice(3))
      expect(answered).toEqual({ a: choice(0), b: choice(3) })
      expect(updateTestAnswer(answered, "a", choice(2))).toEqual({ a: choice(2), b: choice(3) })
      expect(updateTestAnswer(answered, "a", null)).toEqual({ b: choice(3) })
    })

    it("答えた数は今の問題にある答えだけを数える", () => {
      expect(countAnsweredTestExercises(KEYS, { a: choice(0), removed: choice(1) })).toBe(1)
      expect(describeTestAnsweredCount({ answeredCount: 3, exerciseCount: 9 })).toBe("9 問中 3 問に答えています")
    })

    it("全問正解は celebrate、合格は cheer、合格の印がまだは encourage で、見出しと一言が替わる", () => {
      expect(resolveGrammarTestReaction({ chapter: CHAPTER, correctCount: 9, exerciseCount: 9, isPassed: true })).toEqual(
        expect.objectContaining({ heading: "全問正解", message: "6 章 受動態をすべて身に付けました", motion: "celebrate" }),
      )
      expect(resolveGrammarTestReaction({ chapter: CHAPTER, correctCount: 7, exerciseCount: 9, isPassed: true })).toEqual(
        expect.objectContaining({ heading: "合格です", message: "6 章 受動態の章末テストに合格しました", motion: "cheer" }),
      )
      expect(resolveGrammarTestReaction({ chapter: CHAPTER, correctCount: 6, exerciseCount: 9, isPassed: false })).toEqual(
        expect.objectContaining({ heading: "おつかれさまでした", message: "解説を読んで、もう一度挑戦しましょう", motion: "encourage" }),
      )
    })

    it("合格かどうかは api の判定に従い、正答率から決めない", () => {
      expect(resolveGrammarTestReaction({ chapter: CHAPTER, correctCount: 8, exerciseCount: 9, isPassed: false }).motion).toBe("encourage")
    })

    it("次の章があれば「次は」の文、無ければ null", () => {
      expect(describeNextChapterUp({ number: 7, title: "分詞" })).toBe("次は 7 章 分詞 の 7-1 から")
      expect(describeNextChapterUp(null)).toBeNull()
    })

    it("マスが埋まったら主要ボタンはボードに戻る、補助に次の章", () => {
      const actions = resolveTestResultActions({ chapterHref: "/grammar/passive-voice", nextChapter: NEXT_CHAPTER, rewards: rewardsWith([UNIT_TILE]) })
      expect(actions).toEqual({ primary: { href: "/", label: "ボードに戻る" }, secondary: [NEXT_CHAPTER] })
    })

    it("マスが埋まり次の章が無ければ、補助は章のトップ", () => {
      const actions = resolveTestResultActions({ chapterHref: "/grammar/passive-voice", nextChapter: null, rewards: rewardsWith([UNIT_TILE]) })
      expect(actions.secondary).toEqual([{ href: "/grammar/passive-voice", label: "章のトップへ" }])
    })

    it("マスが埋まらず次の章があれば、主要が次の章・補助が章のトップ", () => {
      expect(resolveTestResultActions({ chapterHref: "/grammar/passive-voice", nextChapter: NEXT_CHAPTER, rewards: rewardsWith([]) })).toEqual({
        primary: NEXT_CHAPTER,
        secondary: [{ href: "/grammar/passive-voice", label: "章のトップへ" }],
      })
    })

    it("マスが埋まらず次の章も無ければ、主要が章のトップで補助は無い", () => {
      expect(resolveTestResultActions({ chapterHref: "/grammar/passive-voice", nextChapter: null, rewards: rewardsWith([]) })).toEqual({
        primary: { href: "/grammar/passive-voice", label: "章のトップへ" },
        secondary: [],
      })
    })

    it("点数と正答率（四捨五入した百分率）、前回の結果の文", () => {
      expect(formatTestScore({ correctCount: 7, exerciseCount: 9 })).toBe("7 / 9")
      expect(formatTestRate({ correctCount: 7, exerciseCount: 9 })).toBe("78%")
      expect(describeLastTestSubmission({ correctCount: 6, exerciseCount: 9, submittedDateLabel: "12月4日" })).toBe("前回 6 / 9（12月4日）")
    })

    it("受ける前より高い点だけを最高点の更新とする", () => {
      expect(isNewGrammarTestBest({ correctCount: 8, previousBestCorrectCount: 6 })).toBe(true)
      expect(isNewGrammarTestBest({ correctCount: 6, previousBestCorrectCount: 6 })).toBe(false)
      expect(isNewGrammarTestBest({ correctCount: 5, previousBestCorrectCount: 8 })).toBe(false)
    })

    it("24 時間以内で、今の問題の形で答えられる保存は使う", () => {
      const now = 1_000_000_000
      const savedAnswers = { a: choice(3), c: { text: "is kept", type: "fill_blank" as const } }
      expect(isGrammarTestProgressFresh({ exercises: EXERCISES, now, savedAnswers, savedAt: now - GRAMMAR_TEST_PROGRESS_TTL_MS + 1 })).toBe(true)
    })
  })

  describe("異常系", () => {
    it("未回答があると採点できず、残りの数と最初の未回答の番号を出す", () => {
      expect(canSubmitGrammarTest(KEYS, { a: choice(0) })).toBe(false)
      expect(describeTestSubmitBlocker(KEYS, { a: choice(0) })).toBe("あと 2 問答えると採点できます")
      expect(findFirstUnansweredIndex(KEYS, { a: choice(0), c: choice(1) })).toBe(1)
    })

    it("問題が 0 問なら採点できない", () => {
      expect(canSubmitGrammarTest([], {})).toBe(false)
    })

    it("問題が 0 問なら正答率は 0%", () => {
      expect(formatTestRate({ correctCount: 0, exerciseCount: 0 })).toBe("0%")
    })

    it("初めての採点（受ける前の最高点が無い）は更新と言わない", () => {
      expect(isNewGrammarTestBest({ correctCount: 9, previousBestCorrectCount: null })).toBe(false)
    })

    it("24 時間を過ぎた保存と、今の問題に無いキーを含む保存は使わない", () => {
      const now = 1_000_000_000
      expect(isGrammarTestProgressFresh({ exercises: EXERCISES, now, savedAnswers: { a: choice(0) }, savedAt: now - GRAMMAR_TEST_PROGRESS_TTL_MS })).toBe(false)
      expect(isGrammarTestProgressFresh({ exercises: EXERCISES, now, savedAnswers: { removed: choice(0) }, savedAt: now })).toBe(false)
    })

    it("形式が変わった・選択肢の範囲の外・並べ替えの語が合わない答えを含む保存は使わない", () => {
      const now = 1_000_000_000
      expect(isGrammarTestProgressFresh({ exercises: EXERCISES, now, savedAnswers: { c: choice(0) }, savedAt: now })).toBe(false)
      expect(isGrammarTestProgressFresh({ exercises: EXERCISES, now, savedAnswers: { a: choice(4) }, savedAt: now })).toBe(false)
      expect(isGrammarTestProgressFresh({ exercises: EXERCISES, now, savedAnswers: { b: { tokens: ["The", "cache"], type: "reorder" } }, savedAt: now })).toBe(false)
    })

    it("範囲の外の番号（問題が減った・壊れた保存）は端に寄せる", () => {
      expect(clampTestIndex(5, 3)).toBe(2)
      expect(clampTestIndex(-1, 3)).toBe(0)
      expect(clampTestIndex(1.7, 3)).toBe(1)
    })
  })
})
