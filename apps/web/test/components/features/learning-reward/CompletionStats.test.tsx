import { act, render, screen, within } from "@testing-library/react"

import { CompletionMotionContext } from "@/components/features/learning-reward/completion-motion"
import { CompletionStatCard, CompletionStats } from "@/components/features/learning-reward/CompletionStats"

/**
 * 動きを減らす設定かどうか（matches）を返す matchMedia に差し替える
 */
const stubReducedMotion = (matches: boolean) => {
  vi.stubGlobal("matchMedia", (query: string) => ({
    addEventListener: () => undefined,
    matches,
    media: query,
    removeEventListener: () => undefined,
  }))
}

/**
 * 正解 3 / 4 の札 1 つと内訳の 1 行を描く
 */
const renderCorrectCard = () => render(
  <CompletionStats footnote="初めての問題 +10、正解 3 問 +15">
    <CompletionStatCard format="count" label="正解" order={0} suffix=" / 4" tone="correct" value={3} />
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

    it("数は札の出る時刻（左から 240ms・360ms・480ms）まで 0 のまま待ち、0 から増えて最後の値で止まる", () => {
      vi.useFakeTimers({ toFake: ["performance", "requestAnimationFrame", "cancelAnimationFrame"] })
      stubReducedMotion(false)
      render(
        <CompletionStats footnote={null}>
          <CompletionStatCard format="xp" label="得た XP" order={1} tone="xp" value={80} />
        </CompletionStats>,
      )

      const [value] = screen.getAllByRole("definition")
      act(() => vi.advanceTimersByTime(350))
      expect(readShownValue(value)).toBe("0")
      act(() => vi.advanceTimersByTime(310))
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

    it("時間の札は数えず、最初から最後の値を出す（0:00 から進むとタイマーに見えるため）", () => {
      stubReducedMotion(false)
      render(
        <CompletionStats footnote={null}>
          <CompletionStatCard format="duration" label="時間" order={2} tone="muted" value={372} />
        </CompletionStats>,
      )

      const [value] = screen.getAllByRole("definition")
      expect(readShownValue(value)).toBe("6:12")
    })

    it("完了の区画が動きを止めているとき（開き直し・押して飛ばした後）は、最初から最後の値を出す", () => {
      stubReducedMotion(false)
      render(
        <CompletionMotionContext value={false}>
          <CompletionStats footnote={null}>
            <CompletionStatCard format="xp" label="得た XP" order={1} tone="xp" value={80} />
          </CompletionStats>
        </CompletionMotionContext>,
      )

      const [value] = screen.getAllByRole("definition")
      expect(readShownValue(value)).toBe("+80")
    })

    it("保存中は数の代わりに「…」と「計算しています」を出す", () => {
      stubReducedMotion(true)
      render(
        <CompletionStats footnote={null}>
          <CompletionStatCard isPending format="xp" label="得た XP" order={0} tone="xp" value={10} />
        </CompletionStats>,
      )

      const [value, note] = screen.getAllByRole("definition")
      expect(value.textContent).toBe("…")
      expect(note.textContent).toBe("計算しています")
    })
  })
})
