import { act, render, screen, within } from "@testing-library/react"

import { CompletionStatCard, CompletionStats } from "@/components/features/learning-reward/CompletionStats"

const stubReducedMotion = (matches: boolean) => {
  vi.stubGlobal("matchMedia", (query: string) => ({
    addEventListener: () => undefined,
    matches,
    media: query,
    removeEventListener: () => undefined,
  }))
}

const renderCorrectCard = () => render(
  <CompletionStats footnote="初めての問題 +10、正解 3 問 +15">
    <CompletionStatCard format="count" label="正解" suffix=" / 4" tone="correct" value={3} />
  </CompletionStats>,
)

/**
 * 数える途中の値を描く方（読み上げない方）の文字
 */
const readShownValue = (definition: HTMLElement): string | null => definition.querySelector("[aria-hidden]")?.textContent ?? null

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe("CompletionStatCard", () => {
  describe("正常系", () => {
    it("名前と最後の値を読み上げ、数える途中の値は読み上げない", () => {
      stubReducedMotion(false)
      renderCorrectCard()

      const [value] = screen.getAllByRole("definition")
      expect(screen.getByRole("term").textContent).toBe("正解")
      expect(within(value).getByText("3 / 4").closest("[aria-hidden]")).toBeNull()
      expect(readShownValue(value)).toBe("0 / 4")
    })

    it("数は 0 から増えて最後の値で止まる", () => {
      vi.useFakeTimers({ toFake: ["performance", "requestAnimationFrame", "cancelAnimationFrame"] })
      stubReducedMotion(false)
      render(
        <CompletionStats footnote={null}>
          <CompletionStatCard format="xp" label="得た XP" tone="xp" value={80} />
        </CompletionStats>,
      )

      const [value] = screen.getAllByRole("definition")
      expect(readShownValue(value)).toBe("0")
      act(() => vi.advanceTimersByTime(300))
      const midway = Number(readShownValue(value)?.replace("+", ""))
      expect(midway).toBeGreaterThan(40)
      expect(midway).toBeLessThan(80)
      act(() => vi.advanceTimersByTime(1000))
      expect(readShownValue(value)).toBe("+80")
    })

    it("札の下に内訳の 1 行を出す", () => {
      stubReducedMotion(false)
      renderCorrectCard()

      expect(screen.getByText("初めての問題 +10、正解 3 問 +15")).toBeTruthy()
    })
  })

  describe("異常系", () => {
    it("動きを減らす設定では、最初から最後の値を出す", () => {
      stubReducedMotion(true)
      renderCorrectCard()

      const [value] = screen.getAllByRole("definition")
      expect(readShownValue(value)).toBe("3 / 4")
    })

    it("保存中は数の代わりに「…」と「計算しています」を出す", () => {
      stubReducedMotion(true)
      render(
        <CompletionStats footnote={null}>
          <CompletionStatCard isPending format="xp" label="得た XP" tone="xp" value={10} />
        </CompletionStats>,
      )

      const [value, note] = screen.getAllByRole("definition")
      expect(value.textContent).toBe("…")
      expect(note.textContent).toBe("計算しています")
    })
  })
})
