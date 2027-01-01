import { act, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import type { GetGrammarSectionProgressResponse, GrammarPublicExercise, GrammarSectionCompletionStateResponse } from "@repo/api-schema"

import { GrammarExerciseArea } from "@/components/features/grammar/GrammarExerciseArea"

const answerAction = vi.fn()
const completeAction = vi.fn()

vi.mock("@/app/(with-nav)/grammar/[chapterKey]/[sectionName]/actions", () => ({
  answerGrammarExerciseAction: (...args: unknown[]) => answerAction(...args),
  completeGrammarSectionAction: (...args: unknown[]) => completeAction(...args),
}))

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }))

vi.mock("@/libs/sound-effects", () => ({
  useSoundEffects: () => ({ isEnabled: false, playChoice: vi.fn(), playCorrect: vi.fn(), playWrong: vi.fn(), toggleSoundEnabled: vi.fn() }),
}))

vi.mock("@/components/features/grammar/SectionCompletePanel", () => ({
  SectionCompletePanel: () => <p>完了の区画</p>,
}))

const SECTION_KEY = "passive-voice.basics"

const CHOICE: GrammarPublicExercise = {
  choices: ["throws", "is thrown", "is throwing", "has thrown"],
  context_ja: null,
  hint_ja: null,
  key: "error-thrown",
  prompt_ja: "空所に入る最も適切なものを選んでください。",
  source: "docs",
  sentence: "If the file cannot be found, an error ____.",
  type: "choice",
}

const COMPLETED = {
  isFirstCompletion: true,
  rewards: {
    path: { completed_tiles: [] },
    streak: { current: 1, earned_rescue: false, is_first_of_day: false, milestone: null, rescued_dates: [] },
    weekly_mission: null,
    xp: { breakdown: [], earned: 5 },
  },
  status: "completed",
}

/**
 * 設問 1 問の答えの返事を、正誤と、答えた後の完了の条件で作る
 */
const buildAnsweredResult = ({ completion, isCorrect }: { completion: GrammarSectionCompletionStateResponse, isCorrect: boolean }) => ({
  completion,
  result: { correct_answer: { choice_index: 1, type: "choice" }, explanation_ja: "エラーは投げられる側", is_correct: isCorrect, mistake_ja: "throws は能動態", other_answers: [] },
  status: "answered",
})

const NOT_ANSWERED_PROGRESS: GetGrammarSectionProgressResponse = {
  completed_at: null,
  completion: { can_complete: false, retry_exercise_keys: [], unanswered_exercise_keys: [CHOICE.key] },
  exercises: [],
  section_key: SECTION_KEY,
}

/**
 * GrammarExerciseArea を、設問 1 問（CHOICE）の節の自分の進み progress で描く
 */
const renderArea = (progress: GetGrammarSectionProgressResponse) => render(
  <GrammarExerciseArea
    completedDateLabel={progress.completed_at === null ? null : "12月1日"}
    exercises={[CHOICE]}
    isNextGradedTest={false}
    learnerId={1}
    next={{ href: "/grammar/passive-voice/tenses-and-modals", label: "次の節へ" }}
    nextUp={{ label: "1-2 時制と助動詞の付いた受動態", minutes: 9 }}
    progress={progress}
    sectionLabel="1-1"
    sectionMinutes={9}
    xpTotal={null}
  />,
)

/**
 * 4 択の「is thrown」を選んで答え、正誤の帯（解説）が出て、「次へ」を受け付けるようになる（400ms）まで進める
 */
const answerOnlyExercise = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(screen.getByRole("button", { name: /is thrown$/ }))
  await user.click(screen.getByRole("button", { name: /答える/ }))
  await screen.findAllByText("エラーは投げられる側")
  vi.advanceTimersByTime(400)
}

describe("GrammarExerciseArea", () => {
  beforeEach(() => {
    answerAction.mockReset()
    completeAction.mockReset()
    // jsdom は scrollIntoView と matchMedia を持たない。640px 以上として置く
    Element.prototype.scrollIntoView = vi.fn()
    vi.stubGlobal("matchMedia", () => ({ addEventListener: vi.fn(), matches: false, removeEventListener: vi.fn() }))
    // 「次へ」を受け付けるまでの時間は Date で測るので、Date だけを止めて進める時刻を決める
    vi.useFakeTimers({ toFake: ["Date"] })
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  describe("正常系", () => {
    it("最後の問いに答えた直後は、「次へ」の区画のボタンが「この節を完了する」になり、押すと完了を記録する", async () => {
      answerAction.mockResolvedValueOnce(buildAnsweredResult({ completion: { can_complete: true, retry_exercise_keys: [], unanswered_exercise_keys: [] }, isCorrect: true }))
      completeAction.mockResolvedValueOnce(COMPLETED)
      const user = userEvent.setup()
      renderArea(NOT_ANSWERED_PROGRESS)

      await answerOnlyExercise(user)
      // 「次へ」の区画のボタンは出たときにフォーカスを受けるので、フォーカスがあれば区画の中のボタン。getByRole で、下の完了のボタンと 2 つ並んでいないことも見る
      const completeButton = screen.getByRole("button", { name: /この節を完了する/ })
      expect(document.activeElement).toBe(completeButton)
      expect(screen.queryByRole("button", { name: /^次へ/ })).toBeNull()

      await user.click(completeButton)

      expect(completeAction).toHaveBeenCalledTimes(1)
      expect(completeAction).toHaveBeenCalledWith(SECTION_KEY, expect.objectContaining({ client_activity_id: expect.any(String) }))
      expect(await screen.findByText("完了の区画")).toBeTruthy()
    })

    it("完了した後も、完了の区画の下に答えた問題の一覧を残す", async () => {
      answerAction.mockResolvedValueOnce(buildAnsweredResult({ completion: { can_complete: true, retry_exercise_keys: [], unanswered_exercise_keys: [] }, isCorrect: true }))
      completeAction.mockResolvedValueOnce(COMPLETED)
      const user = userEvent.setup()
      renderArea(NOT_ANSWERED_PROGRESS)

      await answerOnlyExercise(user)
      await user.click(screen.getByRole("button", { name: /この節を完了する/ }))

      expect(await screen.findByText("完了の区画")).toBeTruthy()
      expect(screen.getByText("答えた問題 1").closest("details")?.open).toBe(false)
    })

    it("問題を解いている間は、押せない「この節を完了する」を出さず、完了できる条件の文だけを出す", () => {
      renderArea(NOT_ANSWERED_PROGRESS)

      expect(screen.getByRole("button", { name: /答える/ })).toBeTruthy()
      expect(screen.queryByRole("button", { name: "この節を完了する" })).toBeNull()
      expect(screen.getByText("あと 1 問答えると完了できます")).toBeTruthy()
    })

    it("1 回目の最後の答えが不正解で解き直しが残るときは、「次へ」の区画のボタンは解き直しへ進み、「この節を完了する」は出さず理由の文を出す", async () => {
      answerAction.mockResolvedValueOnce(buildAnsweredResult({ completion: { can_complete: false, retry_exercise_keys: [CHOICE.key], unanswered_exercise_keys: [] }, isCorrect: false }))
      const user = userEvent.setup()
      renderArea(NOT_ANSWERED_PROGRESS)

      await answerOnlyExercise(user)

      expect(screen.getByRole("button", { name: /^間違えた問題を解き直す/ })).toBeTruthy()
      expect(screen.queryByRole("button", { name: "この節を完了する" })).toBeNull()
      expect(screen.getByText("間違えた 1 問をもう一度解くと完了できます")).toBeTruthy()
    })

    it("全問を解き終えて完了していない節を開いたときは、押せる「この節を完了する」を出す", () => {
      renderArea({
        completed_at: null,
        completion: { can_complete: true, retry_exercise_keys: [], unanswered_exercise_keys: [] },
        exercises: [{
          answer_count: 1,
          exercise_key: CHOICE.key,
          first_is_correct: true,
          last_answer: { choice_index: 1, type: "choice" },
          last_result: { correct_answer: { choice_index: 1, type: "choice" }, explanation_ja: "エラーは投げられる側", is_correct: true, mistake_ja: "throws は能動態", other_answers: [] },
        }],
        section_key: SECTION_KEY,
      })

      expect(screen.getByText("確認問題をすべて解き終えました。この節を完了しましょう")).toBeTruthy()
      expect(screen.getByRole<HTMLButtonElement>("button", { name: "この節を完了する" }).disabled).toBe(false)
    })

    it("640px 未満で解き直しへ進むと、何問目か（n / N）が見えるよう、確認問題の見出しの行を上へ送る", async () => {
      // 幅の問い合わせだけを 640px 未満にする
      vi.stubGlobal("matchMedia", (query: string) => ({ addEventListener: vi.fn(), matches: query.includes("40rem"), removeEventListener: vi.fn() }))
      answerAction.mockResolvedValueOnce(buildAnsweredResult({ completion: { can_complete: false, retry_exercise_keys: [CHOICE.key], unanswered_exercise_keys: [] }, isCorrect: false }))
      const user = userEvent.setup()
      renderArea(NOT_ANSWERED_PROGRESS)

      await answerOnlyExercise(user)
      vi.mocked(Element.prototype.scrollIntoView).mockClear()
      await user.click(screen.getByRole("button", { name: /^間違えた問題を解き直す/ }))

      const scrolledElements = vi.mocked(Element.prototype.scrollIntoView).mock.contexts as Element[]
      expect(scrolledElements).toHaveLength(1)
      expect(scrolledElements[0]?.contains(screen.getByRole("heading", { name: "確認問題" }))).toBe(true)
      expect(scrolledElements[0]?.textContent).toMatch(/1 \/ 1/)
    })

    it("完了済みの節をもう一度解くときは、最後の問題の「次へ」の区画のボタンは「解き終える」のままで、完了を送らない", async () => {
      answerAction.mockResolvedValueOnce(buildAnsweredResult({ completion: { can_complete: true, retry_exercise_keys: [], unanswered_exercise_keys: [] }, isCorrect: true }))
      const user = userEvent.setup()
      renderArea({
        completed_at: "2026-12-01T00:00:00.000Z",
        completion: { can_complete: true, retry_exercise_keys: [], unanswered_exercise_keys: [] },
        exercises: [],
        section_key: SECTION_KEY,
      })

      await user.click(screen.getByRole("button", { name: "もう一度解く" }))
      await answerOnlyExercise(user)

      expect(screen.queryByRole("button", { name: /この節を完了する/ })).toBeNull()
      await user.click(screen.getByRole("button", { name: /^解き終える/ }))

      expect(screen.getByText("解き終えました")).toBeTruthy()
      expect(completeAction).not.toHaveBeenCalled()
    })

    it("完了済みの節をもう一度解いている間は、カードの下の「次の節へ」を出さず、解き終えたら出してフォーカスを移す", async () => {
      answerAction.mockResolvedValueOnce(buildAnsweredResult({ completion: { can_complete: true, retry_exercise_keys: [], unanswered_exercise_keys: [] }, isCorrect: true }))
      const user = userEvent.setup()
      renderArea({
        completed_at: "2026-12-01T00:00:00.000Z",
        completion: { can_complete: true, retry_exercise_keys: [], unanswered_exercise_keys: [] },
        exercises: [],
        section_key: SECTION_KEY,
      })
      expect(screen.getByRole("link", { name: "次の節へ" })).toBeTruthy()

      await user.click(screen.getByRole("button", { name: "もう一度解く" }))
      expect(screen.queryByRole("link", { name: "次の節へ" })).toBeNull()
      await answerOnlyExercise(user)
      expect(screen.queryByRole("link", { name: "次の節へ" })).toBeNull()
      await user.click(screen.getByRole("button", { name: /^解き終える/ }))

      expect(document.activeElement).toBe(screen.getByRole("link", { name: "次の節へ" }))
    })
  })

  describe("異常系", () => {
    it("「次へ」の区画のボタンから Enter で完了を送って記録できなかったら、失敗の文を出してフォーカスを「この節を完了する」に戻し、Enter で押し直せる", async () => {
      answerAction.mockResolvedValueOnce(buildAnsweredResult({ completion: { can_complete: true, retry_exercise_keys: [], unanswered_exercise_keys: [] }, isCorrect: true }))
      completeAction.mockResolvedValueOnce({ status: "failed" }).mockResolvedValueOnce(COMPLETED)
      const user = userEvent.setup()
      renderArea(NOT_ANSWERED_PROGRESS)

      await answerOnlyExercise(user)
      await user.keyboard("{Enter}")

      expect((await screen.findByRole("alert")).textContent).toBe("完了を記録できませんでした。もう一度押してください")
      expect(document.activeElement).toBe(screen.getByRole("button", { description: "完了を記録できませんでした。もう一度押してください", name: "この節を完了する" }))

      await user.keyboard("{Enter}")

      expect(completeAction).toHaveBeenCalledTimes(2)
      expect(await screen.findByText("完了の区画")).toBeTruthy()
    })

    it("完了の送信中にほかへ移したフォーカスは、記録できなかったときも奪わない", async () => {
      answerAction.mockResolvedValueOnce(buildAnsweredResult({ completion: { can_complete: true, retry_exercise_keys: [], unanswered_exercise_keys: [] }, isCorrect: true }))
      const failCompletion = vi.fn<(value: { status: "failed" }) => void>()
      completeAction.mockReturnValueOnce(new Promise(resolve => failCompletion.mockImplementation(resolve)))
      const user = userEvent.setup()
      renderArea(NOT_ANSWERED_PROGRESS)

      await answerOnlyExercise(user)
      await user.keyboard("{Enter}")
      const soundToggle = screen.getByRole("button", { name: "効果音" })
      act(() => soundToggle.focus())
      await act(async () => failCompletion({ status: "failed" }))

      expect(await screen.findByRole("alert")).toBeTruthy()
      expect(document.activeElement).toBe(soundToggle)
    })

    it("答えた記録が変わって完了できなかったら、フォーカスを「読み込み直す」に移す", async () => {
      answerAction.mockResolvedValueOnce(buildAnsweredResult({ completion: { can_complete: true, retry_exercise_keys: [], unanswered_exercise_keys: [] }, isCorrect: true }))
      completeAction.mockResolvedValueOnce({ status: "not_ready" })
      const user = userEvent.setup()
      renderArea(NOT_ANSWERED_PROGRESS)

      await answerOnlyExercise(user)
      await user.keyboard("{Enter}")

      expect(await screen.findByText("答えた記録が変わりました。ページを読み込み直してください")).toBeTruthy()
      expect(document.activeElement).toBe(screen.getByRole("button", { name: "読み込み直す" }))
    })
  })
})
