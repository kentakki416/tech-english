import type { CompletedPathTile, GrammarPublicExercise, LearningActivityRewards } from "@repo/api-schema"

import {
  buildGrammarTestFingerprint,
  buildTestSubmitAnswers,
  canSubmitGrammarTest,
  clampTestIndex,
  countAnsweredTestExercises,
  describeLastTestSubmission,
  describeNextChapterUp,
  describeTestAnsweredCount,
  describeTestSubmitBlocker,
  findFirstUnansweredIndex,
  findTestAnswer,
  formatTestRate,
  formatTestScore,
  forTesting,
  isGrammarTestProgressFresh,
  isNewGrammarTestBest,
  listTestResultRows,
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

/**
 * 4 択で、choice_index が index の選択肢を選んだ答えを作る
 */
const buildChoiceAnswer = (index: number) => ({ choice_index: index, type: "choice" as const })

const CHAPTER = { number: 6, title: "受動態" }

const UNIT_TILE: CompletedPathTile = { is_unit_completed: true, key: "passive-voice.test", title: "章末テスト：受動態", unit_title: "受動態", was_stranded: false }

/**
 * 埋まったマス（completedTiles）だけを変えた報酬を作る（連続日数と XP は固定）
 */
const buildRewardsWithCompletedTiles = (completedTiles: CompletedPathTile[]): LearningActivityRewards => ({
  level_up: null,
  path: { completed_tiles: completedTiles },
  streak: { current: 3, earned_rescue: false, is_first_of_day: false, milestone: null, rescued_dates: [] },
  weekly_mission: null,
  xp: { breakdown: [], earned: 0 },
})

const NEXT_CHAPTER = { href: "/grammar/participles", label: "次の章へ" }

describe("test-flow", () => {
  describe("正常系", () => {
    it("全問そろうと採点でき、採点できない理由は出ない", () => {
      const answers = { a: buildChoiceAnswer(0), b: buildChoiceAnswer(1), c: buildChoiceAnswer(2) }
      expect(canSubmitGrammarTest(KEYS, answers)).toBe(true)
      expect(describeTestSubmitBlocker(KEYS, answers)).toBeNull()
      expect(findFirstUnansweredIndex(KEYS, answers)).toBeNull()
    })

    it("送る答えは答えた順ではなく問題の順に並ぶ", () => {
      expect(buildTestSubmitAnswers(KEYS, { b: buildChoiceAnswer(1), a: buildChoiceAnswer(0), c: buildChoiceAnswer(2) }).map(item => item.exercise_key)).toEqual(KEYS)
    })

    it("答えを足す・替える・消す（null）", () => {
      const answered = updateTestAnswer({ a: buildChoiceAnswer(0) }, "b", buildChoiceAnswer(3))
      expect(answered).toEqual({ a: buildChoiceAnswer(0), b: buildChoiceAnswer(3) })
      expect(updateTestAnswer(answered, "a", buildChoiceAnswer(2))).toEqual({ a: buildChoiceAnswer(2), b: buildChoiceAnswer(3) })
      expect(updateTestAnswer(answered, "a", null)).toEqual({ b: buildChoiceAnswer(3) })
    })

    it("答えた数は今の問題にある答えだけを数える", () => {
      expect(countAnsweredTestExercises(KEYS, { a: buildChoiceAnswer(0), removed: buildChoiceAnswer(1) })).toBe(1)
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

    it("次の章があれば「次は」の文（「7-1 から」は途中で折り返さないようにつなぐ）、無ければ null", () => {
      expect(describeNextChapterUp({ number: 7, title: "分詞" })).toBe("次は 7 章 分詞 の 7\u2060-\u20601\u00a0から")
      expect(describeNextChapterUp(null)).toBeNull()
    })

    it("マスが埋まったら主要ボタンはボードに戻る、補助に次の章", () => {
      const actions = resolveTestResultActions({ chapterHref: "/grammar/passive-voice", nextChapter: NEXT_CHAPTER, rewards: buildRewardsWithCompletedTiles([UNIT_TILE]) })
      expect(actions).toEqual({ primary: { href: "/", label: "ボードに戻る" }, secondary: [NEXT_CHAPTER] })
    })

    it("マスが埋まり次の章が無ければ、補助は章のトップ", () => {
      const actions = resolveTestResultActions({ chapterHref: "/grammar/passive-voice", nextChapter: null, rewards: buildRewardsWithCompletedTiles([UNIT_TILE]) })
      expect(actions.secondary).toEqual([{ href: "/grammar/passive-voice", label: "章のトップへ" }])
    })

    it("マスが埋まらず次の章があれば、主要が次の章・補助が章のトップ", () => {
      expect(resolveTestResultActions({ chapterHref: "/grammar/passive-voice", nextChapter: NEXT_CHAPTER, rewards: buildRewardsWithCompletedTiles([]) })).toEqual({
        primary: NEXT_CHAPTER,
        secondary: [{ href: "/grammar/passive-voice", label: "章のトップへ" }],
      })
    })

    it("マスが埋まらず次の章も無ければ、主要が章のトップで補助は無い", () => {
      expect(resolveTestResultActions({ chapterHref: "/grammar/passive-voice", nextChapter: null, rewards: buildRewardsWithCompletedTiles([]) })).toEqual({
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

    it("24 時間以内で、保存したときと同じ問題の保存は使う", () => {
      const now = 1_000_000_000
      const fingerprint = buildGrammarTestFingerprint(EXERCISES)
      expect(isGrammarTestProgressFresh({ fingerprint, now, savedAt: now - GRAMMAR_TEST_PROGRESS_TTL_MS + 1, savedFingerprint: fingerprint })).toBe(true)
    })

    it("答えは自分の値だけを見て、継承した名前（constructor）を答えと取り違えない", () => {
      expect(findTestAnswer({ a: buildChoiceAnswer(1) }, "a")).toEqual(buildChoiceAnswer(1))
      expect(findTestAnswer({}, "constructor")).toBeUndefined()
      expect(canSubmitGrammarTest(["constructor"], {})).toBe(false)
      expect(buildTestSubmitAnswers(["constructor", "a"], { a: buildChoiceAnswer(1) })).toEqual([{ answer: buildChoiceAnswer(1), exercise_key: "a" }])
    })

    it("結果を今の問題の番号と結びつける", () => {
      const result = { correct_answer: buildChoiceAnswer(0), explanation_ja: "解説", is_correct: true, mistake_ja: "間違い", other_answers: [] }
      const items = [{ answer: buildChoiceAnswer(0), exercise_key: "c", result }, { answer: buildChoiceAnswer(0), exercise_key: "a", result }]
      expect(listTestResultRows(EXERCISES, items).map(row => [row.exercise.key, row.number])).toEqual([["c", 3], ["a", 1]])
    })
  })

  describe("異常系", () => {
    it("未回答があると採点できず、残りの数と最初の未回答の番号を出す", () => {
      expect(canSubmitGrammarTest(KEYS, { a: buildChoiceAnswer(0) })).toBe(false)
      expect(describeTestSubmitBlocker(KEYS, { a: buildChoiceAnswer(0) })).toBe("あと 2 問答えると採点できます")
      expect(findFirstUnansweredIndex(KEYS, { a: buildChoiceAnswer(0), c: buildChoiceAnswer(1) })).toBe(1)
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

    it("24 時間を過ぎた保存は使わない", () => {
      const now = 1_000_000_000
      const fingerprint = buildGrammarTestFingerprint(EXERCISES)
      expect(isGrammarTestProgressFresh({ fingerprint, now, savedAt: now - GRAMMAR_TEST_PROGRESS_TTL_MS, savedFingerprint: fingerprint })).toBe(false)
    })

    it("保存した後に教材が直った（同じキーで選択肢の順が替わった・問題が消えた）保存は使わない", () => {
      const now = 1_000_000_000
      const savedFingerprint = buildGrammarTestFingerprint(EXERCISES)
      const [first, ...rest] = EXERCISES
      const reordered = first.type === "choice" ? { ...first, choices: ["x", "w", "y", "z"] } : first
      expect(isGrammarTestProgressFresh({ fingerprint: buildGrammarTestFingerprint([reordered, ...rest]), now, savedAt: now, savedFingerprint })).toBe(false)
      expect(isGrammarTestProgressFresh({ fingerprint: buildGrammarTestFingerprint(rest), now, savedAt: now, savedFingerprint })).toBe(false)
    })

    it("範囲の外の番号（問題が減った・壊れた保存）は端に寄せる", () => {
      expect(clampTestIndex(5, 3)).toBe(2)
      expect(clampTestIndex(-1, 3)).toBe(0)
      expect(clampTestIndex(1.7, 3)).toBe(1)
    })
  })
})
