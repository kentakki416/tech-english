import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import type { GrammarPublicExercise, GrammarSectionCompletionStateResponse } from "@repo/api-schema"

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
  result: { correct_answer: { choice_index: 1, type: "choice" }, explanation_ja: "エラーは投げられる側", is_correct: isCorrect, mistake_ja: "throws は能動態" },
  status: "answered",
})

/**
 * GrammarExerciseArea を、設問 1 問（CHOICE）にまだ答えていない未完了の節で描く
 */
const renderArea = () => render(
  <GrammarExerciseArea
    completedDateLabel={null}
    exercises={[CHOICE]}
    isNextGradedTest={false}
    learnerId={1}
    next={{ href: "/grammar/passive-voice/tenses-and-modals", label: "次の節へ" }}
    nextUp={{ label: "1-2 時制と助動詞の付いた受動態", minutes: 9 }}
    progress={{
      completed_at: null,
      completion: { can_complete: false, retry_exercise_keys: [], unanswered_exercise_keys: [CHOICE.key] },
      exercises: [],
      section_key: SECTION_KEY,
    }}
    sectionLabel="1-1"
    sectionMinutes={9}
    xpTotal={null}
  />,
)

/**
 * 4 択の「is thrown」を選んで答え、正誤の帯（解説）が出るまで待つ
 */
const answerOnlyExercise = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(screen.getByRole("button", { name: /is thrown$/ }))
  await user.click(screen.getByRole("button", { name: /答える/ }))
  await screen.findAllByText("エラーは投げられる側")
}

describe("GrammarExerciseArea", () => {
  beforeEach(() => {
    answerAction.mockReset()
    completeAction.mockReset()
    /**
     * jsdom は scrollIntoView を持たない
     */
    Element.prototype.scrollIntoView = vi.fn()
  })

  describe("正常系", () => {
    it("最後の問いに答えた直後（帯の「次へ」を押す前）から「この節を完了する」を押せ、押すと完了を記録する", async () => {
      answerAction.mockResolvedValueOnce(buildAnsweredResult({ completion: { can_complete: true, retry_exercise_keys: [], unanswered_exercise_keys: [] }, isCorrect: true }))
      completeAction.mockResolvedValueOnce(COMPLETED)
      const user = userEvent.setup()
      renderArea()

      await answerOnlyExercise(user)
      const completeButton = screen.getByRole<HTMLButtonElement>("button", { name: "この節を完了する" })
      expect(completeButton.disabled).toBe(false)
      /**
       * 押せる主要ボタンは「この節を完了する」の 1 つだけ
       */
      expect(screen.getByRole("button", { name: /^次へ/ }).className).not.toContain("bg-primary")

      await user.click(completeButton)

      expect(completeAction).toHaveBeenCalledWith(SECTION_KEY, expect.objectContaining({ client_activity_id: expect.any(String) }))
      expect(await screen.findByText("完了の区画")).toBeTruthy()
    })

    it("間違えた問題が残るときは、帯が出ていても「この節を完了する」を押せず、理由の文を出す", async () => {
      answerAction.mockResolvedValueOnce(buildAnsweredResult({ completion: { can_complete: false, retry_exercise_keys: [CHOICE.key], unanswered_exercise_keys: [] }, isCorrect: false }))
      const user = userEvent.setup()
      renderArea()

      await answerOnlyExercise(user)

      expect(screen.getByRole<HTMLButtonElement>("button", { name: "この節を完了する" }).disabled).toBe(true)
      expect(screen.getByText("間違えた 1 問をもう一度解くと完了できます")).toBeTruthy()
    })
  })
})
