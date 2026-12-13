import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import type { ComponentProps } from "react"

import type { AttemptQuestion } from "@repo/api-schema"

import { QuestionPanel } from "@/components/features/attempt/QuestionPanel"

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

    it("isNavigationVisible が false のときは、設問の番号のボタンと前後の設問へのボタンを出さない", () => {
      renderPanel({ isNavigationVisible: false })

      expect(screen.queryByRole("button", { name: "Q1" })).toBeNull()
      expect(screen.queryByRole("button", { name: "次の設問" })).toBeNull()
    })
  })

  describe("異常系", () => {
    it("和訳を出していないときは選択肢の和訳を出さない", () => {
      renderPanel()

      expect(screen.queryByText("エラーを記録する")).toBeNull()
    })
  })
})
