import { act, renderHook } from "@testing-library/react"

import type { GrammarSectionCompletionStateResponse } from "@repo/api-schema"

import { useExerciseSession } from "@/components/features/grammar/use-exercise-session"

const answerAction = vi.fn()
const completeAction = vi.fn()

vi.mock("@/app/(with-nav)/grammar/[chapterKey]/[sectionName]/actions", () => ({
  answerGrammarExerciseAction: (...args: unknown[]) => answerAction(...args),
  completeGrammarSectionAction: (...args: unknown[]) => completeAction(...args),
}))

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }))

const ANSWERED = {
  completion: { can_complete: false, retry_exercise_keys: [], unanswered_exercise_keys: ["b"] },
  result: { correct_answer: { choice_index: 1, type: "choice" }, explanation_ja: "解説", is_correct: true, mistake_ja: "よくある間違い", other_answers: [] },
  status: "answered",
}

const COMPLETED = {
  isFirstCompletion: true,
  rewards: { path: { completed_tiles: [] }, streak: { current: 1, is_first_of_day: true }, xp: { breakdown: [], earned: 5 } },
  status: "completed",
}

/**
 * useExerciseSession を、設問 a・b にまだ答えていない（記録が無い）未完了の節で、initialCompletion の完了の条件から始める
 */
const renderSession = (initialCompletion: GrammarSectionCompletionStateResponse) =>
  renderHook(() => useExerciseSession({
    completedAt: null,
    exerciseKeys: ["a", "b"],
    initialCompletion,
    initialRecords: [],
    sectionKey: "passive-voice.basics",
  }))

describe("useExerciseSession", () => {
  beforeEach(() => {
    answerAction.mockReset()
    completeAction.mockReset()
  })

  describe("正常系", () => {
    it("送れなかった答えは、同じ client_activity_id と秒数で送り直し、返事が届いたら帯を出す", async () => {
      answerAction.mockResolvedValueOnce({ status: "failed" }).mockResolvedValueOnce(ANSWERED)
      const { result } = renderSession({ can_complete: false, retry_exercise_keys: [], unanswered_exercise_keys: ["a", "b"] })

      await act(async () => result.current.submitAnswer({ choice_index: 1, type: "choice" }))
      expect(result.current.sendStatus).toBe("failed")
      await act(async () => result.current.resendAnswer())

      const [[, first], [, second]] = answerAction.mock.calls
      expect(second).toEqual(first)
      expect(result.current.flow.kind).toBe("feedback")
    })

    it("採点が返った正誤を並べ、末尾で続けて正解した数を返す（次の問題へ進んでも保ち、間違えると 0 に戻る）", async () => {
      answerAction.mockResolvedValueOnce(ANSWERED).mockResolvedValueOnce({
        completion: { can_complete: false, retry_exercise_keys: ["b"], unanswered_exercise_keys: [] },
        result: { ...ANSWERED.result, is_correct: false },
        status: "answered",
      })
      const { result } = renderSession({ can_complete: false, retry_exercise_keys: [], unanswered_exercise_keys: ["a", "b"] })
      expect(result.current.correctStreak).toBe(0)

      await act(async () => result.current.submitAnswer({ choice_index: 1, type: "choice" }))
      expect(result.current.correctStreak).toBe(1)
      act(() => result.current.goNext())
      expect(result.current.correctStreak).toBe(1)
      await act(async () => result.current.submitAnswer({ choice_index: 0, type: "choice" }))

      expect(result.current.correctStreak).toBe(0)
    })

    it("記録できなかった完了は、同じ client_activity_id と秒数で送り直す", async () => {
      completeAction.mockResolvedValueOnce({ status: "failed" }).mockResolvedValueOnce(COMPLETED)
      const { result } = renderSession({ can_complete: true, retry_exercise_keys: [], unanswered_exercise_keys: [] })

      await act(async () => result.current.complete())
      expect(result.current.completeStatus).toBe("failed")
      await act(async () => result.current.complete())

      const [[, first], [, second]] = completeAction.mock.calls
      expect(second).toEqual(first)
      expect(result.current.completedResult?.isFirstCompletion).toBe(true)
    })
  })

  describe("異常系", () => {
    it("返事を待つ間に続けて答えても、送るのは 1 回だけ", async () => {
      answerAction.mockReturnValue(new Promise(() => undefined))
      const { result } = renderSession({ can_complete: false, retry_exercise_keys: [], unanswered_exercise_keys: ["a", "b"] })

      await act(async () => {
        result.current.submitAnswer({ choice_index: 1, type: "choice" })
        result.current.submitAnswer({ choice_index: 1, type: "choice" })
      })

      expect(answerAction).toHaveBeenCalledTimes(1)
    })

    it("web のサーバーに届かず Server Action が投げても、送れなかったとして送り直せる", async () => {
      answerAction.mockRejectedValueOnce(new Error("Failed to fetch")).mockResolvedValueOnce(ANSWERED)
      const { result } = renderSession({ can_complete: false, retry_exercise_keys: [], unanswered_exercise_keys: ["a", "b"] })

      await act(async () => result.current.submitAnswer({ choice_index: 1, type: "choice" }))
      expect(result.current.sendStatus).toBe("failed")
      await act(async () => result.current.resendAnswer())

      expect(result.current.flow.kind).toBe("feedback")
    })

    it("送れなかった答えは続けて正解した数に入れず、送り直して返事が届いたら 1 回だけ数える", async () => {
      answerAction.mockResolvedValueOnce({ status: "failed" }).mockResolvedValueOnce(ANSWERED)
      const { result } = renderSession({ can_complete: false, retry_exercise_keys: [], unanswered_exercise_keys: ["a", "b"] })

      await act(async () => result.current.submitAnswer({ choice_index: 1, type: "choice" }))
      expect(result.current.correctStreak).toBe(0)
      await act(async () => result.current.resendAnswer())

      expect(result.current.correctStreak).toBe(1)
    })
  })
})
