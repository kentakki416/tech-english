import { render, screen } from "@testing-library/react"
import type { ComponentProps } from "react"

import { QuestionSheet } from "@/components/features/attempt/QuestionSheet"
import { FADE_ABOVE_BAR_CLASS } from "@/components/ui/fade-above-bar-class-name"

/**
 * 設問 4 問・回答 1 問の QuestionSheet を描く。overrides で props を差し替える
 */
const renderSheet = (overrides: Partial<ComponentProps<typeof QuestionSheet>> = {}) =>
  render(
    <QuestionSheet
      answeredCount={1}
      currentIndex={0}
      isOpen
      questionCount={4}
      tabs={<button type="button">Q1</button>}
      submitButton={<button type="button">提出する</button>}
      onToggle={vi.fn()}
      {...overrides}
    >
      <p>設問の中身</p>
    </QuestionSheet>,
  )

describe("QuestionSheet", () => {
  describe("正常系", () => {
    it("開いているときは、設問の番号のボタン（tabs）・「本文に戻る」・設問・提出ボタンを出す", () => {
      renderSheet()

      expect(screen.getByRole("button", { name: "Q1" })).toBeTruthy()
      expect(screen.getByRole("button", { expanded: true, name: "本文に戻る" })).toBeTruthy()
      expect(screen.getByText("設問の中身")).toBeTruthy()
      expect(screen.getByRole("button", { name: "提出する" })).toBeTruthy()
    })

    it("開閉しても開閉のボタンは同じ要素のままで、押した後もフォーカスが残る", () => {
      const { rerender } = renderSheet({ isOpen: false })
      const toggle = screen.getByRole("button", { expanded: false })
      toggle.focus()

      rerender(
        <QuestionSheet
          answeredCount={1}
          currentIndex={0}
          isOpen
          questionCount={4}
          tabs={<button type="button">Q1</button>}
          submitButton={<button type="button">提出する</button>}
          onToggle={vi.fn()}
        >
          <p>設問の中身</p>
        </QuestionSheet>,
      )

      expect(screen.getByRole("button", { expanded: true })).toBe(toggle)
      expect(document.activeElement).toBe(toggle)
    })

    it("開いているときは、提出の区画の線の上に、裏へ続く設問の切れ目を淡くするシートの地の色の層を、読み上げと押す操作から外して重ねる", () => {
      renderSheet()

      /**
       * jsdom はスタイルを計算しないので、淡い地を重ねるクラスで確かめる
       */
      const submitArea = screen.getByRole("button", { name: "提出する" }).parentElement
      const fade = submitArea?.parentElement?.querySelector(":scope > span[aria-hidden]")
      expect(submitArea?.className).toContain("border-t")
      expect(fade?.className).toContain(FADE_ABOVE_BAR_CLASS)
      expect(fade?.className).toContain("to-surface")
    })
  })

  describe("異常系", () => {
    it("閉じているときは、回答数と開くボタンだけを出し、tabs と設問は出さない", () => {
      renderSheet({ isOpen: false })

      expect(screen.getByRole("button", { expanded: false, name: /回答 1 \/ 4.*Q1 を開く/ })).toBeTruthy()
      expect(screen.queryByRole("button", { name: "Q1" })).toBeNull()
      expect(screen.queryByText("設問の中身")).toBeNull()
    })
  })
})
