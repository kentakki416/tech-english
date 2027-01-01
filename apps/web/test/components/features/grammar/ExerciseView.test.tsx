import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { createRef } from "react"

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

const CORRECT_FEEDBACK: ExerciseFeedback = {
  answer: { choice_index: 1, type: "choice" },
  exerciseKey: "error-thrown",
  phase: "first_pass",
  result: {
    correct_answer: { choice_index: 1, type: "choice" },
    explanation_ja: "エラーは投げられる側",
    is_correct: true,
    mistake_ja: "throws は能動態",
    other_answers: [],
  },
}

const FILL_BLANK_FEEDBACK: ExerciseFeedback = {
  answer: { text: "calls", type: "fill_blank" },
  exerciseKey: "handler-called",
  phase: "first_pass",
  result: {
    correct_answer: { text: "is called", type: "fill_blank" },
    explanation_ja: "ハンドラは呼ばれる側",
    is_correct: false,
    mistake_ja: "calls は能動態",
    other_answers: [],
  },
}

/**
 * jsdom は matchMedia を持たない。640px 未満か（isNarrow）と、動きを減らす設定か（isReduced）を返す偽物に差し替える
 */
const stubMatchMedia = ({ isNarrow = false, isReduced = false }: { isNarrow?: boolean, isReduced?: boolean } = {}) => {
  vi.stubGlobal("matchMedia", (query: string) => ({
    addEventListener: vi.fn(),
    matches: query.includes("40rem") ? isNarrow : query.includes("reduce") ? isReduced : false,
    removeEventListener: vi.fn(),
  }))
}

/**
 * jsdom は scroll-margin を計算しないので、getComputedStyle の scroll-margin だけを上下のバーと張り付いた区画の高さに差し替える
 */
const stubScrollMargins = ({ bottom, top }: { bottom: number, top: number }) => {
  const readComputedStyle = window.getComputedStyle.bind(window)
  vi.spyOn(window, "getComputedStyle").mockImplementation(element => new Proxy(readComputedStyle(element), {
    get: (style, key) => {
      if (key === "scrollMarginBottom") return `${bottom}px`
      if (key === "scrollMarginTop") return `${top}px`
      const value: unknown = Reflect.get(style, key, style)
      return typeof value === "function" ? value.bind(style) : value
    },
  }))
}

type VerticalRect = { bottom: number, top: number }

/**
 * 正誤の帯（「正しい答え：」を持つ箱）と、答えた選択肢の行・正解の選択肢の行（4 択）か答えの欄（空所の入力欄を持つ文の外側）の画面の上での位置を置く。ほかの要素は 0
 */
const stubRects = ({
  answerArea,
  band,
  correctChoice,
  userChoice,
}: {
  answerArea?: VerticalRect
  band: VerticalRect
  correctChoice?: VerticalRect
  userChoice?: VerticalRect
}) => {
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    const bandElement = screen.queryByText("正しい答え：")?.closest("div")?.parentElement
    const answerAreaElement = screen.queryByRole("textbox")?.closest("p")?.parentElement
    const position = (userChoice && this.matches("[data-user-choice]") ? userChoice : undefined)
      ?? (correctChoice && this.matches("[data-correct-choice]") ? correctChoice : undefined)
      ?? (answerArea && this === answerAreaElement ? answerArea : undefined)
      ?? (this === bandElement ? band : { bottom: 0, top: 0 })
    return { ...position, height: position.bottom - position.top, left: 0, right: 0, width: 0, x: 0, y: position.top, toJSON: () => ({}) }
  })
}

/**
 * 次の問題へ進んだときに送る先の要素（advanceTarget）と「答える」のボタン（submitButton）の画面の上での位置を置く。ほかの要素は 0
 */
const stubAdvanceRects = ({ advanceTarget, submitButton }: { advanceTarget: VerticalRect, submitButton: VerticalRect }) => {
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    const position = this === screen.queryByTestId("advance-scroll-target") ? advanceTarget
      : this === screen.queryByRole("button", { name: /答える/ }) ? submitButton
        : { bottom: 0, top: 0 }
    return { ...position, height: position.bottom - position.top, left: 0, right: 0, width: 0, x: 0, y: position.top, toJSON: () => ({}) }
  })
}

/**
 * 帯が出てから「次へ」を受け付けるまでの時間を進める
 */
const passNextLock = () => vi.advanceTimersByTime(400)

/**
 * ExerciseView を、4 択の問題（表示の順は ORDER）・採点の前・送っていない状態で、カードの前に置いた送り先の要素と一緒に描き、props で上書きする。
 * onNext・onResend・onSubmit のモックと、送り先の要素の ref（advanceScrollTarget）を返す
 */
const renderView = (props: Partial<Parameters<typeof ExerciseView>[0]> = {}) => {
  const handlers = { onNext: vi.fn(), onResend: vi.fn(), onSubmit: vi.fn() }
  const advanceScrollTarget = createRef<HTMLDivElement>()
  render(
    <>
      <div ref={advanceScrollTarget} data-testid="advance-scroll-target" />
      <ExerciseView
        advanceScrollTargetRef={advanceScrollTarget}
        choiceOrder={ORDER}
        correctStreak={0}
        exercise={CHOICE}
        feedback={null}
        isRetry={false}
        nextLabel="次の問題へ"
        sendStatus="idle"
        shouldFocusPrompt
        {...handlers}
        {...props}
      />
    </>,
  )
  return { ...handlers, advanceScrollTarget }
}

describe("ExerciseView", () => {
  beforeEach(() => {
    // jsdom は scrollIntoView・scrollBy を持たない
    Element.prototype.scrollIntoView = vi.fn()
    window.scrollBy = vi.fn()
    stubMatchMedia()
    // 帯が出てからの時間は Date で測るので、Date だけを止めて進める時刻を決める
    vi.useFakeTimers({ toFake: ["Date"] })
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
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

    it("3 問続けて正解して帯が出たら、正誤の行に「3 連続」の札を出し、読み上げの文にも続ける", () => {
      renderView({ correctStreak: 3, feedback: CORRECT_FEEDBACK })

      const badge = screen.getByText("3 問連続")
      expect(badge.parentElement?.textContent).toBe("3連続3 問連続")
      expect(badge.closest("div")?.querySelector("p")?.textContent).toBe("✓正解")
      expect(screen.getByRole("status").textContent).toBe("正解。正しい答えは B is thrown です。3 問連続で正解です")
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

    it("640px 以上で正誤の帯が出たら、「次へ」ではなく、「次へ」から帯の下端までの区画をスクロールで入れる", () => {
      renderView({ feedback: FEEDBACK })

      const nextButton = screen.getByRole("button", { name: /次の問題へ/ })
      const scrolledElements = vi.mocked(Element.prototype.scrollIntoView).mock.contexts
      expect(scrolledElements).toContain(nextButton.parentElement)
      expect(scrolledElements).not.toContain(nextButton)
      expect(window.scrollBy).not.toHaveBeenCalled()
    })

    it("640px 未満で正誤の帯が出たら、帯の下端が張り付いた区画の上に来るまで送る", () => {
      stubMatchMedia({ isNarrow: true })
      stubScrollMargins({ bottom: 134, top: 104 })
      stubRects({ band: { bottom: 700, top: 480 }, userChoice: { bottom: 356, top: 300 } })

      renderView({ feedback: CORRECT_FEEDBACK })

      // jsdom の画面の高さは 768px。帯の下端 700 を、768 − 134 = 634 まで上げる
      expect(window.scrollBy).toHaveBeenCalledWith({ behavior: "smooth", top: 66 })
      expect(Element.prototype.scrollIntoView).not.toHaveBeenCalled()
    })

    it("640px 未満で正解して帯が長いときは、答えた選択肢の上端が上のバーと目次の帯の下に来るところで止める（正解のはねを見せる）", () => {
      stubMatchMedia({ isNarrow: true })
      stubScrollMargins({ bottom: 134, top: 104 })
      stubRects({ band: { bottom: 1000, top: 480 }, userChoice: { bottom: 356, top: 300 } })

      renderView({ feedback: CORRECT_FEEDBACK })

      expect(window.scrollBy).toHaveBeenCalledWith({ behavior: "smooth", top: 196 })
    })

    it("640px 未満で間違えて帯が長いときは、答えた選択肢と正解の選択肢の行のうち上にある方の上端が、上のバーと目次の帯の下に来るところで止める", () => {
      stubMatchMedia({ isNarrow: true })
      stubScrollMargins({ bottom: 134, top: 104 })
      // 表示の順では、正解の is thrown が 2 番目、答えた throws が 4 番目
      stubRects({ band: { bottom: 1000, top: 480 }, correctChoice: { bottom: 224, top: 168 }, userChoice: { bottom: 356, top: 300 } })

      renderView({ feedback: FEEDBACK })

      expect(window.scrollBy).toHaveBeenCalledWith({ behavior: "smooth", top: 64 })
    })

    it("640px 未満で 4 択でない問題の帯が長いときは、答えの欄の上端が上のバーと目次の帯の下に来るところで止める", () => {
      stubMatchMedia({ isNarrow: true })
      stubScrollMargins({ bottom: 134, top: 104 })
      stubRects({ answerArea: { bottom: 340, top: 260 }, band: { bottom: 1000, top: 380 } })

      renderView({ exercise: FILL_BLANK, feedback: FILL_BLANK_FEEDBACK })

      // 帯を全部入れる量は 1000 − 634 = 366。答えの欄の上端 260 を 104 より上へは送らないので 156 で止める
      expect(window.scrollBy).toHaveBeenCalledWith({ behavior: "smooth", top: 156 })
    })

    it("640px 未満で動きを減らす設定なら、帯へは一度に送る", () => {
      stubMatchMedia({ isNarrow: true, isReduced: true })
      stubScrollMargins({ bottom: 134, top: 104 })
      stubRects({ band: { bottom: 700, top: 480 }, userChoice: { bottom: 356, top: 300 } })

      renderView({ feedback: CORRECT_FEEDBACK })

      expect(window.scrollBy).toHaveBeenCalledWith({ behavior: "auto", top: 66 })
    })

    it("640px 未満で次の問題に進んだら、見出しにスクロールせずにフォーカスを移してから、送り先の要素を上端に合わせて送る", () => {
      stubMatchMedia({ isNarrow: true })
      const focus = vi.spyOn(HTMLElement.prototype, "focus")

      const { advanceScrollTarget } = renderView()

      const heading = screen.getByRole("heading", { name: CHOICE.prompt_ja })
      const scrollIntoViewMock = vi.mocked(Element.prototype.scrollIntoView).mock
      expect(scrollIntoViewMock.calls).toEqual([[{ behavior: "smooth", block: "start" }]])
      expect(scrollIntoViewMock.contexts).toEqual([advanceScrollTarget.current])
      const headingFocusIndex = focus.mock.contexts.indexOf(heading)
      expect(focus.mock.calls[headingFocusIndex]).toEqual([{ preventScroll: true }])
      expect(focus.mock.invocationCallOrder[headingFocusIndex]).toBeLessThan(scrollIntoViewMock.invocationCallOrder[0] ?? 0)
      expect(document.activeElement).toBe(heading)
    })

    it("640px 以上で次の問題に進み、送り先の要素の上端から「答える」の下端までが目次の帯の下と画面の下端の間に入っていれば、見出しにフォーカスを移すだけで送らない（境界値）", () => {
      stubScrollMargins({ bottom: 0, top: 48 })
      // jsdom の画面の高さは 768px。上端は scroll-margin-top の 48、下端は画面の下端ちょうど
      stubAdvanceRects({ advanceTarget: { bottom: 76, top: 48 }, submitButton: { bottom: 768, top: 724 } })

      renderView()

      expect(document.activeElement).toBe(screen.getByRole("heading", { name: CHOICE.prompt_ja }))
      expect(Element.prototype.scrollIntoView).not.toHaveBeenCalled()
    })

    it("640px 以上で次の問題に進み、「答える」が画面の下の外にあれば、見出しにスクロールせずにフォーカスを移してから、送り先の要素を上端に合わせて送る（境界値）", () => {
      stubScrollMargins({ bottom: 0, top: 48 })
      stubAdvanceRects({ advanceTarget: { bottom: 341, top: 313 }, submitButton: { bottom: 769, top: 725 } })
      const focus = vi.spyOn(HTMLElement.prototype, "focus")

      const { advanceScrollTarget } = renderView()

      const heading = screen.getByRole("heading", { name: CHOICE.prompt_ja })
      const scrollIntoViewMock = vi.mocked(Element.prototype.scrollIntoView).mock
      expect(scrollIntoViewMock.calls).toEqual([[{ behavior: "smooth", block: "start" }]])
      expect(scrollIntoViewMock.contexts).toEqual([advanceScrollTarget.current])
      const headingFocusIndex = focus.mock.contexts.indexOf(heading)
      expect(focus.mock.calls[headingFocusIndex]).toEqual([{ preventScroll: true }])
      expect(focus.mock.invocationCallOrder[headingFocusIndex]).toBeLessThan(scrollIntoViewMock.invocationCallOrder[0] ?? 0)
      expect(document.activeElement).toBe(heading)
    })

    it("640px 以上で次の問題に進み、送り先の要素の上端が目次の帯（scroll-margin-top）の裏にあれば、送り先の要素を上端に合わせて送る（境界値）", () => {
      stubScrollMargins({ bottom: 0, top: 48 })
      stubAdvanceRects({ advanceTarget: { bottom: 75, top: 47 }, submitButton: { bottom: 360, top: 316 } })

      const { advanceScrollTarget } = renderView()

      expect(vi.mocked(Element.prototype.scrollIntoView).mock.contexts).toEqual([advanceScrollTarget.current])
    })

    it("640px 以上で動きを減らす設定なら、送り先の要素へは一度に送る", () => {
      stubMatchMedia({ isReduced: true })
      stubAdvanceRects({ advanceTarget: { bottom: 900, top: 872 }, submitButton: { bottom: 1400, top: 1356 } })

      renderView()

      expect(vi.mocked(Element.prototype.scrollIntoView).mock.calls).toEqual([[{ behavior: "auto", block: "start" }]])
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

    it("「次へ」の上で Enter を押しても 1 回だけ進む", async () => {
      const user = userEvent.setup()
      const { onNext } = renderView({ feedback: FEEDBACK })
      passNextLock()

      await user.keyboard("{Enter}")

      expect(onNext).toHaveBeenCalledTimes(1)
    })

    it("「次へ」は、「答える」が出ていた区画に「答える」と入れ替わって出る", () => {
      const { rerender } = render(<></>)
      const handlers = { onNext: vi.fn(), onResend: vi.fn(), onSubmit: vi.fn() }
      const view = (feedback: ExerciseFeedback | null) => (
        <ExerciseView advanceScrollTargetRef={createRef()} choiceOrder={ORDER} correctStreak={0} exercise={CHOICE} feedback={feedback} isRetry={false} nextLabel="次の問題へ" sendStatus="idle" shouldFocusPrompt={false} {...handlers} />
      )
      rerender(view(null))
      const answerBar = screen.getByRole("button", { name: /答える/ }).closest("div")?.parentElement

      rerender(view(FEEDBACK))

      expect(screen.getByRole("button", { name: /次の問題へ/ }).closest("div")?.parentElement).toBe(answerBar)
    })
  })

  describe("異常系", () => {
    it("帯が出てから 400ms 未満の「次へ」（「答える」を続けて押した 2 回目）は受けず、帯を残す（境界値）", async () => {
      const user = userEvent.setup()
      const { onNext } = renderView({ feedback: FEEDBACK })

      vi.advanceTimersByTime(399)
      await user.click(screen.getByRole("button", { name: /次の問題へ/ }))
      await user.keyboard("{Enter}")
      expect(onNext).not.toHaveBeenCalled()
      expect(screen.getByText("もう一度見てみましょう")).toBeTruthy()

      vi.advanceTimersByTime(1)
      await user.click(screen.getByRole("button", { name: /次の問題へ/ }))
      expect(onNext).toHaveBeenCalledTimes(1)
    })

    it("続けて正解した数が 2 なら、「N 連続」の札を出さず、読み上げも正しい答えで終える（境界値）", () => {
      renderView({ correctStreak: 2, feedback: CORRECT_FEEDBACK })

      expect(screen.queryByText(/問連続/)).toBeNull()
      expect(screen.getByRole("status").textContent).toBe("正解。正しい答えは B is thrown です")
    })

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
      // 開いたときの送りは別のテストで確かめるので、Enter を押した後の呼び出しだけを見る
      vi.mocked(Element.prototype.scrollIntoView).mockClear()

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
