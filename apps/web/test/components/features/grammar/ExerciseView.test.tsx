import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import type { GrammarPublicExercise } from "@repo/api-schema"

import { ExerciseView } from "@/components/features/grammar/ExerciseView"
import type { ExerciseFeedback } from "@/features/grammar/exercise-flow"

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

const REORDER: GrammarPublicExercise = {
  context_ja: null,
  hint_ja: null,
  key: "cache-cleared",
  prompt_ja: "並べ替えてください",
  source: "docs",
  tokens: ["cache", "The", "cleared"],
  type: "reorder",
}

const FILL_BLANK: GrammarPublicExercise = {
  context_ja: null,
  hint_ja: null,
  key: "handler-called",
  prompt_ja: "受動態にして空所に入れてください",
  source: "docs",
  sentence: "The handler ____ (call) every time.",
  type: "fill_blank",
}

/**
 * 表示の 1 番目は元の 2 番目（is throwing）、2 番目は元の 1 番目（is thrown）
 */
const ORDER = [2, 1, 3, 0]

const FEEDBACK: ExerciseFeedback = {
  answer: { choice_index: 0, type: "choice" },
  exerciseKey: "error-thrown",
  phase: "first_pass",
  result: {
    correct_answer: { choice_index: 1, type: "choice" },
    explanation_ja: "エラーは投げられる側",
    is_correct: false,
    mistake_ja: "throws は能動態",
    other_answers: [],
  },
}

/**
 * ExerciseView を、4 択の問題（表示の順は ORDER）・採点の前・送っていない状態で描き、props で上書きする。onNext・onResend・onSubmit のモックを返す
 */
const renderView = (props: Partial<Parameters<typeof ExerciseView>[0]> = {}) => {
  const handlers = { onNext: vi.fn(), onResend: vi.fn(), onSubmit: vi.fn() }
  render(
    <ExerciseView
      choiceOrder={ORDER}
      exercise={CHOICE}
      feedback={null}
      isRetry={false}
      nextLabel="次の問題へ"
      sendStatus="idle"
      shouldFocusPrompt
      {...handlers}
      {...props}
    />,
  )
  return handlers
}

describe("ExerciseView", () => {
  beforeEach(() => {
    /**
     * jsdom は scrollIntoView を持たない
     */
    Element.prototype.scrollIntoView = vi.fn()
  })

  describe("正常系", () => {
    it("数字のキーは表示の位置で選び、答えは元の番号で送る", async () => {
      const user = userEvent.setup()
      const { onSubmit } = renderView()

      await user.keyboard("2")
      expect(screen.getByRole("button", { name: "B is thrown", pressed: true })).toBeTruthy()

      await user.keyboard("{Enter}")
      expect(onSubmit).toHaveBeenCalledWith({ choice_index: 1, type: "choice" })
    })

    it("選んだ選択肢の上でもう一度 Enter を押すと答える", async () => {
      const user = userEvent.setup()
      const { onSubmit } = renderView()

      await user.click(screen.getByRole("button", { name: "A is throwing" }))
      await user.keyboard("{Enter}")

      expect(onSubmit).toHaveBeenCalledWith({ choice_index: 2, type: "choice" })
    })

    it("答えると正誤の帯に正しい答え（表示の記号）と解説・よくある間違いを出し、フォーカスは「次へ」に移る", () => {
      renderView({ feedback: FEEDBACK })

      expect(screen.getByText("もう一度見てみましょう")).toBeTruthy()
      expect(screen.getByRole("status").textContent).toContain("不正解。正しい答えは B is thrown です")
      expect(screen.getByText("throws は能動態")).toBeTruthy()
      expect(document.activeElement).toBe(screen.getByRole("button", { name: /次の問題へ/ }))
    })

    it("ほかの答え方があれば、正しい答えの下に「 ／ 」で区切って英文として出し、読み上げには「・」でつないで続ける", () => {
      renderView({
        exercise: FILL_BLANK,
        feedback: {
          answer: { text: "can't", type: "fill_blank" },
          exerciseKey: "handler-called",
          phase: "first_pass",
          result: {
            correct_answer: { text: "can't", type: "fill_blank" },
            explanation_ja: "否定の解説",
            is_correct: true,
            mistake_ja: "否定のよくある間違い",
            other_answers: [{ text: "cannot", type: "fill_blank" }, { text: "can not", type: "fill_blank" }],
          },
        },
      })

      expect(screen.getByText("ほかの答え方：").parentElement?.textContent).toBe("ほかの答え方：cannot ／ can not")
      expect(screen.getByText("cannot ／ can not").closest("[lang=en]")).toBeTruthy()
      expect(screen.getByRole("status").textContent).toBe("正解。正しい答えは can't です。ほかの答え方は cannot・can not です")
    })

    it("ほかの答え方が無ければ、その行を出さず、読み上げも正しい答えで終える", () => {
      renderView({ feedback: FEEDBACK })

      expect(screen.queryByText("ほかの答え方：")).toBeNull()
      expect(screen.getByRole("status").textContent).toBe("不正解。正しい答えは B is thrown です")
    })

    it("正誤の帯が出たら、「次へ」ではなく、「次へ」から帯の下端までの区画をスクロールで入れる", () => {
      renderView({ feedback: FEEDBACK })

      const nextButton = screen.getByRole("button", { name: /次の問題へ/ })
      const scrolledElements = vi.mocked(Element.prototype.scrollIntoView).mock.contexts
      expect(scrolledElements).toContain(nextButton.parentElement)
      expect(scrolledElements).not.toContain(nextButton)
    })

    it("選んでいない選択肢の上の Enter は、答えずにその選択肢を選ぶ", async () => {
      const user = userEvent.setup()
      const { onSubmit } = renderView()

      await user.keyboard("1")
      await user.tab()
      await user.keyboard("{Enter}")

      expect(onSubmit).not.toHaveBeenCalled()
      expect(screen.getByRole("button", { name: "B is thrown", pressed: true })).toBeTruthy()
    })

    it("並べ替えで全部置いた後の Backspace は、続けて押しても 1 語ずつ戻し、フォーカスをカードの中に残す", async () => {
      const user = userEvent.setup()
      renderView({ choiceOrder: [], exercise: REORDER })
      for (const token of ["The", "cache", "cleared"]) await user.click(screen.getByRole("button", { name: token }))
      expect(document.activeElement).toBe(screen.getByRole("button", { name: /答える/ }))

      await user.keyboard("{Backspace}")
      await user.keyboard("{Backspace}")

      expect(screen.getByRole("group", { name: "並べた語" }).textContent).toBe("The")
      expect(document.activeElement?.textContent).toBe("The")
    })

    it("帯の「次へ」の上で Enter を押しても 1 回だけ進む", async () => {
      const user = userEvent.setup()
      const { onNext } = renderView({ feedback: FEEDBACK })

      await user.keyboard("{Enter}")

      expect(onNext).toHaveBeenCalledTimes(1)
    })
  })

  describe("異常系", () => {
    it("選ぶまでは「答える」を押せず、理由を読み上げる", () => {
      renderView()
      const button = screen.getByRole<HTMLButtonElement>("button", { name: /答える/ })
      expect(button.disabled).toBe(true)
      expect(document.getElementById(button.getAttribute("aria-describedby") ?? "")?.textContent).toBe("選択肢を 1 つ選んでください")
    })

    it("穴埋めに日本語の文字があれば Enter でも送らず、その文字と英字で入力することを読み上げて、理由を画面に入れる", async () => {
      const user = userEvent.setup()
      const { onSubmit } = renderView({ exercise: FILL_BLANK })

      await user.type(screen.getByRole("textbox", { name: "空所に入る語" }), "ｉｓ　ｃａｌｌｅｄ。{Enter}")

      expect(onSubmit).not.toHaveBeenCalled()
      const button = screen.getByRole<HTMLButtonElement>("button", { name: /答える/ })
      expect(button.disabled).toBe(true)
      const reason = document.getElementById(button.getAttribute("aria-describedby") ?? "")
      expect(reason?.textContent).toBe("「。」は日本語の文字です。英字で入力してください")
      expect(vi.mocked(Element.prototype.scrollIntoView).mock.contexts).toContain(reason)
      expect(screen.getByRole("textbox", { name: "空所に入る語" }).getAttribute("aria-describedby")).toBe(reason?.id)

      await user.clear(screen.getByRole("textbox", { name: "空所に入る語" }))
      await user.type(screen.getByRole("textbox", { name: "空所に入る語" }), "ｉｓ　ｃａｌｌｅｄ{Enter}")
      expect(onSubmit).toHaveBeenCalledWith({ text: "ｉｓ　ｃａｌｌｅｄ", type: "fill_blank" })
    })

    it("4 択で選ぶ前の Enter は、答えずに理由へもスクロールしない（問いの見出しを画面の外へ送らない）", async () => {
      const user = userEvent.setup()
      const { onSubmit } = renderView()

      await user.keyboard("{Enter}")

      expect(onSubmit).not.toHaveBeenCalled()
      expect(vi.mocked(Element.prototype.scrollIntoView)).not.toHaveBeenCalled()
    })

    it("送信中も選択肢はボタンのまま残す（Enter で答えた選択肢からフォーカスを外さない）", () => {
      renderView({ sendStatus: "sending" })
      expect(screen.getAllByRole("button", { name: /^[A-D] / })).toHaveLength(4)
    })

    it("送れなかったら答えを残したまま「もう一度送る」を出し、フォーカスをそこへ移す", async () => {
      const user = userEvent.setup()
      const { onResend } = renderView({ sendStatus: "failed" })
      expect(document.activeElement).toBe(screen.getByRole("button", { name: "もう一度送る" }))

      await user.click(screen.getByRole("button", { name: "もう一度送る" }))

      expect(screen.getByRole("alert").textContent).toContain("送れませんでした")
      expect(onResend).toHaveBeenCalledTimes(1)
    })
  })
})
