import type { GrammarSectionCompletionStateResponse } from "@repo/api-schema"

import {
  applyAnswerToRecords,
  buildExerciseQueue,
  countFirstCorrect,
  describeCompletionBlocker,
  listAnsweredRecords,
  type ExerciseFeedback,
  type ExerciseRecord,
  resolveExerciseFlowState,
  sortExerciseRecords,
} from "@/features/grammar/exercise-flow"

const KEYS = ["a", "b", "c"]

const correctResult = {
  correct_answer: { choice_index: 1, type: "choice" as const },
  explanation_ja: "解説",
  is_correct: true,
  mistake_ja: "よくある間違い",
  other_answers: [],
}

const wrongResult = { ...correctResult, is_correct: false }

/**
 * 設問の答えの記録（既定は 1 回答えて 1 回目で正解）を作る。overrides で項目を上書きする
 */
const buildRecord = (overrides: Partial<ExerciseRecord> & { exercise_key: string }): ExerciseRecord => ({
  answer_count: 1,
  first_is_correct: true,
  last_answer: { choice_index: 1, type: "choice" },
  last_result: correctResult,
  ...overrides,
})

/**
 * 節の完了の状態（既定はまだ完了できず、未回答も解き直しも無い）を作る。overrides で項目を上書きする
 */
const buildCompletion = (overrides: Partial<GrammarSectionCompletionStateResponse> = {}): GrammarSectionCompletionStateResponse => ({
  can_complete: false,
  retry_exercise_keys: [],
  unanswered_exercise_keys: [],
  ...overrides,
})

/**
 * 答えの帯の内容（4 択の答えと、正解か不正解の結果）を作る
 */
const buildFeedback = (exerciseKey: string, phase: ExerciseFeedback["phase"], isCorrect = true): ExerciseFeedback => ({
  answer: { choice_index: 0, type: "choice" },
  exerciseKey,
  phase,
  result: isCorrect ? correctResult : wrongResult,
})

/**
 * 節の練習問題の状態を、既定の入力（未完了・帯なし・記録なし・復習でない）を input で上書きして求める
 */
const resolveFlow = (input: Partial<Parameters<typeof resolveExerciseFlowState>[0]>) =>
  resolveExerciseFlowState({
    completedAt: null,
    completion: buildCompletion(),
    exerciseKeys: KEYS,
    feedback: null,
    records: [],
    reviewIndex: null,
    ...input,
  })

describe("buildExerciseQueue", () => {
  describe("正常系", () => {
    it("未回答があれば 1 回目を節の順に出す", () => {
      expect(buildExerciseQueue({
        completion: buildCompletion({ retry_exercise_keys: ["a"], unanswered_exercise_keys: ["c", "b"] }),
        exerciseKeys: KEYS,
      })).toEqual({ keys: ["b", "c"], phase: "first_pass" })
    })

    it("未回答が無く解き直しがあれば解き直しを節の順に出す", () => {
      expect(buildExerciseQueue({
        completion: buildCompletion({ retry_exercise_keys: ["c", "a"] }),
        exerciseKeys: KEYS,
      })).toEqual({ keys: ["a", "c"], phase: "retry" })
    })

    it("両方無ければ ready", () => {
      expect(buildExerciseQueue({ completion: buildCompletion({ can_complete: true }), exerciseKeys: KEYS })).toEqual({ keys: [], phase: "ready" })
    })
  })

  describe("異常系", () => {
    it("中身に無いキーは出さない", () => {
      expect(buildExerciseQueue({
        completion: buildCompletion({ unanswered_exercise_keys: ["removed"] }),
        exerciseKeys: KEYS,
      })).toEqual({ keys: [], phase: "ready" })
    })
  })
})

describe("resolveExerciseFlowState", () => {
  describe("正常系", () => {
    it("まだ 1 問も答えていなければ 1 問目を「1 / 3」で出す", () => {
      expect(resolveFlow({ completion: buildCompletion({ unanswered_exercise_keys: KEYS }) })).toEqual({
        exerciseKey: "a",
        kind: "answering",
        phase: "first_pass",
        position: { current: 1, done: 0, label: "1 / 3", total: 3 },
      })
    })

    it("2 問答えた後は 3 問目を「3 / 3」で出す", () => {
      const flow = resolveFlow({
        completion: buildCompletion({ unanswered_exercise_keys: ["c"] }),
        records: [buildRecord({ exercise_key: "a" }), buildRecord({ exercise_key: "b" })],
      })
      expect(flow).toMatchObject({ exerciseKey: "c", kind: "answering", position: { label: "3 / 3" } })
    })

    it("帯が出ている間は、返事で completion が変わっても帯の問題のまま、答えた数で数える", () => {
      const flow = resolveFlow({
        completion: buildCompletion({ unanswered_exercise_keys: ["c"] }),
        feedback: buildFeedback("b", "first_pass"),
        records: [buildRecord({ exercise_key: "a" }), buildRecord({ exercise_key: "b" })],
      })
      expect(flow).toMatchObject({ feedback: { exerciseKey: "b" }, kind: "feedback", nextLabel: "次の問題へ", position: { done: 2, label: "2 / 3" } })
    })

    it("1 回目の最後の帯で解き直しがあれば「間違えた問題を解き直す」", () => {
      const flow = resolveFlow({
        completion: buildCompletion({ retry_exercise_keys: ["a"] }),
        feedback: buildFeedback("c", "first_pass"),
        records: [buildRecord({ exercise_key: "a", first_is_correct: false }), buildRecord({ exercise_key: "b" }), buildRecord({ exercise_key: "c" })],
      })
      expect(flow).toMatchObject({ kind: "feedback", nextLabel: "間違えた問題を解き直す", position: { label: "3 / 3" } })
    })

    it("解き直しは間違えた問題の数で「解き直し 1 / 2」", () => {
      const flow = resolveFlow({
        completion: buildCompletion({ retry_exercise_keys: ["a", "c"] }),
        records: [
          buildRecord({ exercise_key: "a", first_is_correct: false }),
          buildRecord({ exercise_key: "b" }),
          buildRecord({ exercise_key: "c", first_is_correct: false }),
        ],
      })
      expect(flow).toEqual({ exerciseKey: "a", kind: "answering", phase: "retry", position: { current: 1, done: 0, label: "解き直し 1 / 2", total: 2 } })
    })

    it("解き直しの途中の帯は「次の問題へ」、最後の帯は「次へ」", () => {
      const records = [
        buildRecord({ answer_count: 2, exercise_key: "a", first_is_correct: false }),
        buildRecord({ exercise_key: "b" }),
        buildRecord({ exercise_key: "c", first_is_correct: false }),
      ]
      expect(resolveFlow({
        completion: buildCompletion({ retry_exercise_keys: ["c"] }),
        feedback: buildFeedback("a", "retry"),
        records,
      })).toMatchObject({ nextLabel: "次の問題へ", position: { label: "解き直し 1 / 2" } })
      expect(resolveFlow({
        completion: buildCompletion({ can_complete: true }),
        feedback: buildFeedback("c", "retry", false),
        records: records.map(record => (record.exercise_key === "c" ? { ...record, answer_count: 2 } : record)),
      })).toMatchObject({ nextLabel: "次へ", position: { label: "解き直し 2 / 2" } })
    })

    it("未回答も解き直しも無ければ ready", () => {
      expect(resolveFlow({ completion: buildCompletion({ can_complete: true }) })).toEqual({ kind: "ready" })
    })

    it("完了済みの節は completed", () => {
      expect(resolveFlow({ completedAt: "2026-12-03T01:00:00.000Z" })).toEqual({ kind: "completed" })
    })

    it("復習は全問を節の順に出し、最後の帯は「解き終える」、その後は review_done", () => {
      const completedAt = "2026-12-03T01:00:00.000Z"
      expect(resolveFlow({ completedAt, reviewIndex: 0 })).toMatchObject({ exerciseKey: "a", phase: "review", position: { label: "1 / 3" } })
      expect(resolveFlow({ completedAt, feedback: buildFeedback("c", "review"), reviewIndex: 2 })).toMatchObject({ kind: "feedback", nextLabel: "解き終える" })
      expect(resolveFlow({ completedAt, reviewIndex: 3 })).toEqual({ kind: "review_done" })
    })
  })
})

describe("describeCompletionBlocker", () => {
  describe("正常系", () => {
    it("未回答だけ・解き直しだけ・両方で、残りを数で伝える", () => {
      expect(describeCompletionBlocker(buildCompletion({ unanswered_exercise_keys: ["a", "b"] }))).toBe("あと 2 問答えると完了できます")
      expect(describeCompletionBlocker(buildCompletion({ retry_exercise_keys: ["a"] }))).toBe("間違えた 1 問をもう一度解くと完了できます")
      expect(describeCompletionBlocker(buildCompletion({ retry_exercise_keys: ["a"], unanswered_exercise_keys: ["c"] })))
        .toBe("あと 1 問答え、間違えた 1 問をもう一度解くと完了できます")
    })

    it("どちらも無ければ null", () => {
      expect(describeCompletionBlocker(buildCompletion({ can_complete: true }))).toBeNull()
    })
  })
})

describe("applyAnswerToRecords", () => {
  describe("正常系", () => {
    it("初めての答えは行を足し、1 回目の正誤を返事の正誤にする", () => {
      const records = applyAnswerToRecords([], { answer: { choice_index: 0, type: "choice" }, exerciseKey: "a", result: wrongResult })
      expect(records).toEqual([{ answer_count: 1, exercise_key: "a", first_is_correct: false, last_answer: { choice_index: 0, type: "choice" }, last_result: wrongResult }])
    })

    it("2 回目は回数を増やして最後の答えを替え、1 回目の正誤とほかの行は変えない", () => {
      const other = buildRecord({ exercise_key: "b" })
      const records = applyAnswerToRecords(
        [buildRecord({ exercise_key: "a", first_is_correct: false, last_result: wrongResult }), other],
        { answer: { choice_index: 1, type: "choice" }, exerciseKey: "a", result: correctResult },
      )
      expect(records[0]).toMatchObject({ answer_count: 2, first_is_correct: false, last_result: { is_correct: true } })
      expect(records[1]).toBe(other)
    })
  })
})

describe("countFirstCorrect", () => {
  describe("異常系", () => {
    it("中身に無い設問の記録は数えない", () => {
      expect(countFirstCorrect(["a"], [buildRecord({ exercise_key: "a" }), buildRecord({ exercise_key: "removed" })])).toBe(1)
    })
  })
})

describe("sortExerciseRecords", () => {
  describe("正常系", () => {
    it("節の中身の順に並べる", () => {
      const records = [buildRecord({ exercise_key: "c" }), buildRecord({ exercise_key: "a" })]
      expect(sortExerciseRecords(KEYS, records).map(record => record.exercise_key)).toEqual(["a", "c"])
    })
  })

  describe("異常系", () => {
    it("中身に無い設問の記録は落とす", () => {
      expect(sortExerciseRecords(KEYS, [buildRecord({ exercise_key: "removed" })])).toEqual([])
    })
  })
})

describe("listAnsweredRecords", () => {
  const records = [buildRecord({ exercise_key: "c" }), buildRecord({ exercise_key: "a", first_is_correct: false })]

  describe("正常系", () => {
    it("答えている問題（解き直しを含む）は、答えるまで一覧から外し、ほかは節の順に並べる", () => {
      const flow = resolveFlow({ completion: buildCompletion({ retry_exercise_keys: ["a"] }), records })
      expect(listAnsweredRecords({ exerciseKeys: KEYS, flow, records }).map(record => record.exercise_key)).toEqual(["c"])
    })

    it("帯が出た後と完了の後は、全部含める", () => {
      const feedbackFlow = resolveFlow({ completion: buildCompletion({ can_complete: true }), feedback: buildFeedback("a", "retry"), records })
      expect(listAnsweredRecords({ exerciseKeys: KEYS, flow: feedbackFlow, records }).map(record => record.exercise_key)).toEqual(["a", "c"])
      expect(listAnsweredRecords({ exerciseKeys: KEYS, flow: { kind: "completed" }, records })).toHaveLength(2)
    })
  })
})
