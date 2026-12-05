import { fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import type { GrammarPublicExercise } from "@repo/api-schema"

import { FillBlankExercise } from "@/components/features/grammar/FillBlankExercise"

type FillBlankData = Extract<GrammarPublicExercise, { type: "fill_blank" }>

const EXERCISE: FillBlankData = {
  context_ja: null,
  hint_ja: null,
  key: "handler-called",
  prompt_ja: "空所に入れてください",
  source: "api_reference",
  sentence: "The `onChange` handler ____ (call) every time.",
  type: "fill_blank",
}

describe("FillBlankExercise", () => {
  describe("正常系", () => {
    it("空所の場所に入力欄を出し、Enter で答える", async () => {
      const user = userEvent.setup()
      const onSubmitRequest = vi.fn()
      render(<FillBlankExercise exercise={EXERCISE} feedback={null} text="is called" onSubmitRequest={onSubmitRequest} onTextChange={vi.fn()} />)

      await user.click(screen.getByRole("textbox", { name: "空所に入る語" }))
      await user.keyboard("{Enter}")

      expect(onSubmitRequest).toHaveBeenCalledTimes(1)
      expect(screen.getByText("onChange").tagName).toBe("CODE")
    })
  })

  describe("異常系", () => {
    it("変換中の Enter（確定）では答えない", () => {
      const onSubmitRequest = vi.fn()
      render(<FillBlankExercise exercise={EXERCISE} feedback={null} text="よばれる" onSubmitRequest={onSubmitRequest} onTextChange={vi.fn()} />)

      fireEvent.keyDown(screen.getByRole("textbox", { name: "空所に入る語" }), { isComposing: true, key: "Enter" })

      expect(onSubmitRequest).not.toHaveBeenCalled()
    })

    it("onTextChange を渡さない（採点の後）と読み取りだけ", () => {
      render(<FillBlankExercise exercise={EXERCISE} feedback={null} text="is called" onSubmitRequest={vi.fn()} />)
      expect(screen.getByRole("textbox", { name: "空所に入る語" }).hasAttribute("readonly")).toBe(true)
    })
  })
})
