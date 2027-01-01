import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import type { ComponentProps } from "react"

import type { AttemptQuestion } from "@repo/api-schema"

import { QuestionPanel } from "@/components/features/attempt/QuestionPanel"
import { FADE_ABOVE_BAR_CLASS, FADE_ABOVE_BAR_CLEARANCE_CLASS } from "@/components/ui/fade-above-bar-class-name"

const QUESTION: AttemptQuestion = {
  id: 11,
  choices: ["It retries the request.", "It drops the request.", "It logs the error.", "It stops the server."],
  choices_ja: ["リクエストをやり直す", "リクエストを捨てる", "エラーを記録する", "サーバーを止める"],
  order_index: 0,
  prompt: "What does the client do when the token expires?",
  prompt_ja: "トークンの期限が切れたとき、クライアントは何をするか。",
  type: "detail",
}

/**
 * 設問 1 つの QuestionPanel を描き、onChoose のモックを返す。overrides で props を差し替える
 */
const renderPanel = (overrides: Partial<ComponentProps<typeof QuestionPanel>> = {}) => {
  const onChoose = vi.fn()
  render(
    <QuestionPanel
      answers={{}}
      currentIndex={0}
      questions={[QUESTION]}
      translatedQuestionIds={new Set()}
      onChoose={onChoose}
      onMove={vi.fn()}
      onToggleTranslation={vi.fn()}
      {...overrides}
    />,
  )
  return { onChoose }
}

describe("QuestionPanel", () => {
  describe("正常系", () => {
    it("選択肢を押すと設問の ID と選択肢の番号で onChoose を呼ぶ", async () => {
      const { onChoose } = renderPanel()

      await userEvent.setup().click(screen.getByRole("button", { name: /It logs the error\./ }))

      expect(onChoose).toHaveBeenCalledWith(11, 2)
    })

    it("選んだ選択肢だけが押された状態になる", () => {
      renderPanel({ answers: { 11: 1 } })

      expect(screen.getByRole("button", { name: /It drops the request\./ }).getAttribute("aria-pressed")).toBe("true")
      expect(screen.getByRole("button", { name: /It retries the request\./ }).getAttribute("aria-pressed")).toBe("false")
    })

    it("和訳を出しているときは選択肢の和訳を出す", () => {
      renderPanel({ translatedQuestionIds: new Set([11]) })

      expect(screen.getByText("エラーを記録する")).toBeTruthy()
    })

    it("問い・選択肢とその和訳のバッククォートで囲んだ英語はコードの見た目にし、バッククォートを出さない", () => {
      const codeQuestion: AttemptQuestion = {
        ...QUESTION,
        choices: ["A `[CHANGE]` note is added.", "The version goes up.", "The repository moves.", "The release is skipped."],
        choices_ja: ["`[CHANGE]` の印を付ける。", "バージョンが上がる。", "リポジトリが移る。", "リリースを飛ばす。"],
        prompt: "Why does the example `UPDATE` fail?",
        prompt_ja: "例の `UPDATE` が失敗するのはなぜですか。",
      }
      renderPanel({ questions: [codeQuestion], translatedQuestionIds: new Set([11]) })

      const heading = screen.getByRole("heading", { name: /Why does the example UPDATE fail\?/ })
      expect(heading.querySelector("code")?.textContent).toBe("UPDATE")
      expect(screen.getAllByText("UPDATE").map(element => element.tagName)).toEqual(["CODE", "CODE"])
      expect(screen.getAllByText("[CHANGE]").map(element => element.tagName)).toEqual(["CODE", "CODE"])
      expect(document.body.textContent).not.toContain("`")
    })

    it("問いの見出しで、何問目かも読み上げる", () => {
      renderPanel()

      expect(screen.getByRole("heading", { name: /^Q1（1 問中）What does the client do/ })).toBeTruthy()
    })

    it("次のまだの設問へ送られて設問が替わったら、問いにフォーカスを移す", () => {
      const nextQuestion: AttemptQuestion = { ...QUESTION, id: 12, prompt: "Which status code does the server return?" }
      const props = {
        answers: { 11: 2 },
        questions: [QUESTION, nextQuestion],
        translatedQuestionIds: new Set<number>(),
        onChoose: vi.fn(),
        onMove: vi.fn(),
        onToggleTranslation: vi.fn(),
      }
      const { rerender } = render(<QuestionPanel {...props} currentIndex={0} />)

      rerender(<QuestionPanel {...props} currentIndex={1} enterDirection="forward" />)

      expect(document.activeElement).toBe(screen.getByRole("heading", { name: /Which status code/ }))
    })

    it("isNavigationVisible が false のときは、設問の番号のボタンと前後の設問へのボタンを出さない", () => {
      renderPanel({ isNavigationVisible: false })

      expect(screen.queryByRole("button", { name: "Q1" })).toBeNull()
      expect(screen.queryByRole("button", { name: "次の設問" })).toBeNull()
    })

    it.each([
      { isNavigationVisible: true, placement: "2 列（前後のボタンの区画の上）" },
      { isNavigationVisible: false, placement: "下のシート（提出の区画の上）" },
    ])("$placement では、幅に依らず、下に重なる淡い地の分の下の余白とスクロールの余白を取る", ({ isNavigationVisible }) => {
      renderPanel({ isNavigationVisible })

      // jsdom はスタイルを計算しないので、余白のクラスで確かめる
      const scroller = screen.getByRole("heading", { name: /What does the client do/ }).closest(".overflow-y-auto")
      const classNames = scroller?.className.split(" ") ?? []
      expect(classNames).toEqual(expect.arrayContaining(FADE_ABOVE_BAR_CLEARANCE_CLASS.split(" ")))
      expect(classNames.filter(token => /:(pb|py|scroll-pb)-/.test(token))).toEqual([])
    })

    it("前後の設問へのボタンの区画の上に、裏へ続く選択肢の切れ目を淡くする層を、読み上げと押す操作から外して重ねる", () => {
      renderPanel()

      const navigationArea = screen.getByRole("button", { name: /次の設問/ }).parentElement
      const fade = navigationArea?.parentElement?.querySelector(":scope > span[aria-hidden]")
      expect(fade?.className).toContain(FADE_ABOVE_BAR_CLASS)
    })
  })

  describe("異常系", () => {
    it("和訳を出していないときは選択肢の和訳を出さない", () => {
      renderPanel()

      expect(screen.queryByText("エラーを記録する")).toBeNull()
    })

    it("番号や前後のボタンで移ったとき（enterDirection が null）は、設問が替わってもフォーカスを動かさない", () => {
      const nextQuestion: AttemptQuestion = { ...QUESTION, id: 12, prompt: "Which status code does the server return?" }
      const props = {
        answers: { 11: 2 },
        questions: [QUESTION, nextQuestion],
        translatedQuestionIds: new Set<number>(),
        onChoose: vi.fn(),
        onMove: vi.fn(),
        onToggleTranslation: vi.fn(),
      }
      const { rerender } = render(<QuestionPanel {...props} currentIndex={0} />)

      rerender(<QuestionPanel {...props} currentIndex={1} />)

      expect(document.activeElement).toBe(document.body)
    })
  })
})
