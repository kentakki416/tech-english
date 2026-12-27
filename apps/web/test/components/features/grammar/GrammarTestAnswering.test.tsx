import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import type { GetGrammarTestResponse, SubmitGrammarTestResponse } from "@repo/api-schema"

import { GrammarTestAnswering, type GrammarTestSessionStart } from "@/components/features/grammar/GrammarTestAnswering"

const BASE = { context_ja: null, hint_ja: null, source: "docs" as const }

const TEST: GetGrammarTestResponse = {
  chapter_key: "passive-voice",
  exercises: [
    {
      ...BASE,
      choices: ["throws", "is thrown", "is throwing", "has thrown"],
      key: "error-thrown",
      prompt_ja: "空所に入る最も適切なものを選んでください。",
      sentence: "If the file cannot be found, an error ____.",
      type: "choice",
    },
    { ...BASE, key: "cache-cleared", prompt_ja: "並べ替えてください", tokens: ["cache", "The", "cleared"], type: "reorder" },
    { ...BASE, key: "logs-kept", prompt_ja: "受動態にして空所に入れてください", sentence: "Logs ____ (keep) for 30 days.", type: "fill_blank" },
  ],
  key: "passive-voice.test",
  minutes: 10,
  title: "章末テスト：受動態",
}

/**
 * 表示の 1 番目は元の 2 番目（is throwing）、2 番目は元の 1 番目（is thrown）
 */
const CHOICE_ORDERS = new Map([["error-thrown", [2, 1, 3, 0]], ["cache-cleared", []], ["logs-kept", []]])

const CLIENT_ACTIVITY_ID = "0c7e5f2a-9b14-4d36-8a1e-2f6b3c9d4e51"

const RESPONSE: SubmitGrammarTestResponse = {
  best_correct_count: 3,
  correct_count: 3,
  exercise_count: 3,
  is_best_passed: true,
  is_first_submission: true,
  is_passed: true,
  results: [],
  rewards: {
    level_up: null,
    path: { completed_tiles: [] },
    streak: { current: 1, earned_rescue: false, is_first_of_day: false, milestone: null, rescued_dates: [] },
    weekly_mission: null,
    xp: { breakdown: [], earned: 0 },
  },
}

const STORAGE_KEY = "grammar-test-progress:1:passive-voice"

/**
 * 3 問の TEST の答える画面を、start で上書きした始まりの状態で描く。onSubmit・onSubmitted のモックと、問題を差し替えて描き直す関数を返す
 */
const renderAnswering = (
  onSubmit = vi.fn().mockResolvedValue({ response: RESPONSE, status: "submitted" }),
  start: Partial<GrammarTestSessionStart> = {},
) => {
  const onSubmitted = vi.fn()
  const sessionStart = { activeSeconds: 0, answers: {}, clientActivityId: CLIENT_ACTIVITY_ID, currentIndex: 0, exercisesFingerprint: "fingerprint", isSubmitPending: false, ...start }
  /**
   * test の問題で、答える画面の要素を作る
   */
  const buildAnswering = (test: GetGrammarTestResponse) => (
    <GrammarTestAnswering
      chapterHref="/grammar/passive-voice"
      choiceOrders={CHOICE_ORDERS}
      start={sessionStart}
      storageKey={STORAGE_KEY}
      test={test}
      title="第 6 章 受動態 章末テスト"
      onSubmit={onSubmit}
      onSubmitted={onSubmitted}
    />
  )
  const { rerender } = render(buildAnswering(TEST))
  return { onSubmit, onSubmitted, rerenderWithTest: (test: GetGrammarTestResponse) => rerender(buildAnswering(test)) }
}

/**
 * 3 問すべてに答える。1 問目は数字のキーで選び、2 問目は語を順に押して並べ、3 問目は空所に入力する（問題は j のキーで次へ移る）
 */
const answerAll = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.keyboard("2")
  await user.keyboard("j")
  for (const token of ["The", "cache", "cleared"]) await user.click(screen.getByRole("button", { name: token }))
  await user.keyboard("j")
  await user.type(screen.getByRole("textbox", { name: "空所に入る語" }), "are kept")
}

describe("GrammarTestAnswering", () => {
  beforeEach(() => {
    /**
     * jsdom は scrollIntoView を持たない
     */
    Element.prototype.scrollIntoView = vi.fn()
  })

  afterEach(() => {
    window.localStorage.clear()
  })

  describe("正常系", () => {
    it("番号のタブで問題を移ると、前に選んだ答えが選ばれた状態で出る", async () => {
      const user = userEvent.setup()
      renderAnswering()

      await user.keyboard("2")
      await user.click(screen.getByRole("button", { name: "問 2" }))
      expect(screen.getByRole("heading", { name: "並べ替えてください" })).toBeTruthy()

      await user.click(screen.getByRole("button", { name: "問 1（回答済み）" }))
      expect(screen.getByRole("button", { name: "B is thrown", pressed: true })).toBeTruthy()
    })

    it("J / K で問題を移り、入力欄の中では J を奪わない", async () => {
      const user = userEvent.setup()
      renderAnswering()

      await user.keyboard("j")
      await user.keyboard("j")
      const input = screen.getByRole("textbox", { name: "空所に入る語" })
      await user.type(input, "j")
      expect((input as HTMLInputElement).value).toBe("j")
      expect(screen.getByRole("button", { current: "step" }).textContent).toBe("3")

      await user.click(document.body)
      await user.keyboard("k")
      expect(screen.getByRole("button", { current: "step" }).textContent).toBe("2")
    })

    it("全問そろうと採点でき、答えを問題の順に始めたときの client_activity_id で送る", async () => {
      const user = userEvent.setup()
      const { onSubmit, onSubmitted } = renderAnswering()

      await answerAll(user)
      await user.click(screen.getAllByRole("button", { name: /採点する/ })[1])

      expect(onSubmit).toHaveBeenCalledWith({
        active_seconds: expect.any(Number),
        answers: [
          { answer: { choice_index: 1, type: "choice" }, exercise_key: "error-thrown" },
          { answer: { tokens: ["The", "cache", "cleared"], type: "reorder" }, exercise_key: "cache-cleared" },
          { answer: { text: "are kept", type: "fill_blank" }, exercise_key: "logs-kept" },
        ],
        client_activity_id: CLIENT_ACTIVITY_ID,
      })
      expect(onSubmitted).toHaveBeenCalledWith({ activeSeconds: expect.any(Number), response: RESPONSE })
      expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull()
    })

    it("並べ替えを全部置く前に問題を移っても、戻ると置いた語が残る", async () => {
      const user = userEvent.setup()
      renderAnswering()

      await user.click(screen.getByRole("button", { name: "問 2" }))
      await user.click(screen.getByRole("button", { name: "The" }))
      await user.keyboard("j")
      await user.keyboard("k")

      expect(screen.getByRole("group", { name: "並べた語" }).textContent).toBe("The")
    })

    it("採点の応答を待つ間に別のタブで始めた受験の保存は、採点が通っても消さない", async () => {
      const user = userEvent.setup()
      let another = ""
      renderAnswering(vi.fn().mockImplementation(async () => {
        await new Promise(resolve => setTimeout(resolve, 0))
        another = JSON.stringify({ ...JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}"), clientActivityId: "another-activity" })
        window.localStorage.setItem(STORAGE_KEY, another)
        return { response: RESPONSE, status: "submitted" }
      }))

      await answerAll(user)
      await user.click(screen.getAllByRole("button", { name: /採点する/ })[1])

      expect(window.localStorage.getItem(STORAGE_KEY)).toBe(another)
    })

    it("答えるたびに端末へ保存する", async () => {
      const user = userEvent.setup()
      renderAnswering()

      await user.keyboard("2")

      const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "null")
      expect(saved).toMatchObject({ answers: { "error-thrown": { choice_index: 1, type: "choice" } }, clientActivityId: CLIENT_ACTIVITY_ID, currentIndex: 0 })
    })
  })

  describe("異常系", () => {
    it("全問そろうまで「採点する」は押せず、残りの数と未回答の問題へのリンクを出す", async () => {
      const user = userEvent.setup()
      renderAnswering()

      await user.keyboard("2")
      await user.click(screen.getByRole("button", { name: "問 3" }))

      const submitButtons = screen.getAllByRole("button", { name: /採点する/ })
      for (const button of submitButtons) expect((button as HTMLButtonElement).disabled).toBe(true)
      expect(screen.getByText("あと 2 問答えると採点できます")).toBeTruthy()

      await user.click(screen.getByRole("button", { name: "問 2 へ" }))
      expect(screen.getByRole("heading", { name: "並べ替えてください" })).toBeTruthy()
    })

    it("穴埋めに日本語の文字があれば未回答のままにし、入力欄の下に理由を出して、Enter で理由を画面に入れる", async () => {
      const user = userEvent.setup()
      const { onSubmit } = renderAnswering()

      await user.keyboard("2")
      await user.keyboard("j")
      for (const token of ["The", "cache", "cleared"]) await user.click(screen.getByRole("button", { name: token }))
      await user.keyboard("j")
      await user.type(screen.getByRole("textbox", { name: "空所に入る語" }), "ａｒｅ　ｋｅｐｔ。{Enter}")

      const reason = screen.getByText("「。」は日本語の文字です。英字で入力してください")
      expect(screen.getByRole("textbox", { name: "空所に入る語" }).getAttribute("aria-describedby")).toBe(reason.id)
      expect(vi.mocked(Element.prototype.scrollIntoView).mock.contexts).toContain(reason)
      /**
       * 張り付いた前後のボタンの区画の上へ出す scroll-margin（jsdom は位置を計算しないので、位置を決めるクラスを見る）
       */
      expect(reason.className).toContain("max-sm:scroll-mb-[calc(var(--bottom-action-bar-h,0px)+8px)]")
      expect(screen.getByText("あと 1 問答えると採点できます")).toBeTruthy()
      expect(onSubmit).not.toHaveBeenCalled()
    })

    it("送れなかったら答えを変えられず、「もう一度送る」で同じ答えと client_activity_id のまま送り直す", async () => {
      const user = userEvent.setup()
      const onSubmit = vi.fn()
        .mockResolvedValueOnce({ status: "failed" })
        .mockResolvedValueOnce({ response: RESPONSE, status: "submitted" })
      const { onSubmitted } = renderAnswering(onSubmit)

      await answerAll(user)
      await user.keyboard("{Enter}")
      expect(screen.getByRole("alert").textContent).toContain("採点できませんでした")

      await user.click(screen.getByRole("button", { name: "問 1（回答済み）" }))
      await user.keyboard("1")
      await user.click(screen.getByRole("button", { name: "もう一度送る" }))
      expect(onSubmit).toHaveBeenCalledTimes(2)
      expect(onSubmit.mock.calls[1][0].answers).toEqual(onSubmit.mock.calls[0][0].answers)
      expect(onSubmit.mock.calls[1][0].client_activity_id).toBe(CLIENT_ACTIVITY_ID)
      expect(onSubmitted).toHaveBeenCalledTimes(1)
    })

    it("採点を送って成否が分からないまま閉じた受験は、続きから開いても答えを変えられず、同じ答えで送り直す", async () => {
      const user = userEvent.setup()
      const answers = { "cache-cleared": { tokens: ["The", "cache", "cleared"], type: "reorder" as const }, "error-thrown": { choice_index: 1, type: "choice" as const }, "logs-kept": { text: "are kept", type: "fill_blank" as const } }
      const { onSubmit } = renderAnswering(undefined, { answers, isSubmitPending: true })

      expect(screen.getByRole("alert").textContent).toContain("採点できませんでした")
      await user.keyboard("1")
      expect(screen.getByRole("button", { name: "B is thrown", pressed: true })).toBeTruthy()

      await user.click(screen.getByRole("button", { name: "もう一度送る" }))
      expect(onSubmit.mock.calls[0][0].answers).toEqual([
        { answer: answers["error-thrown"], exercise_key: "error-thrown" },
        { answer: answers["cache-cleared"], exercise_key: "cache-cleared" },
        { answer: answers["logs-kept"], exercise_key: "logs-kept" },
      ])
    })

    it("問題が更新された（invalid）ときは読み込み直しを案内する", async () => {
      const user = userEvent.setup()
      renderAnswering(vi.fn().mockResolvedValue({ status: "invalid" }))

      await answerAll(user)
      await user.keyboard("{Enter}")

      expect(screen.getByRole("alert").textContent).toContain("問題が更新されました")
      expect(screen.getByRole("button", { name: "読み込み直す" })).toBeTruthy()
    })

    it("問題が更新された（invalid）ときは端末の保存を消し、新しい問題で描き直されても書き戻さない", async () => {
      const user = userEvent.setup()
      const { rerenderWithTest } = renderAnswering(vi.fn().mockResolvedValue({ status: "invalid" }))

      await answerAll(user)
      await user.keyboard("{Enter}")
      rerenderWithTest({ ...TEST, exercises: TEST.exercises.map(exercise => exercise.key === "logs-kept" ? { ...exercise, key: "logs-kept-renamed" } : exercise) })

      expect(screen.getByRole("alert").textContent).toContain("問題が更新されました")
      expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull()
    })
  })
})
