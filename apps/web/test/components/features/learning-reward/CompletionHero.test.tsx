import { act, fireEvent, render, screen } from "@testing-library/react"

import { CompletionHero } from "@/components/features/learning-reward/CompletionHero"
import { CompletionStatCard, CompletionStats } from "@/components/features/learning-reward/CompletionStats"
import type { LumiReactionContent } from "@/features/learning-reward/completion-reaction"

const playChime = vi.fn()

vi.mock("@/libs/sound-effects", () => ({
  useSoundEffects: () => ({ isEnabled: true, playChime, playChoice: vi.fn(), playFlip: vi.fn(), toggleSoundEnabled: vi.fn() }),
}))

const CELEBRATE: LumiReactionContent = { alt: "全問正解して跳ねて喜ぶルミ", heading: "全問正解", message: "根拠まで正しく読めています", motion: "celebrate" }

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
 * 全問正解の反応と正解の札 1 つで完了の区画を描く。効果音・動かすか・連続日数・間違えた問題は引数で差し替える
 */
const renderHero = ({
  hasChime = false,
  isAnimated = true,
  streakDays = null,
  wrongAnswers = null,
}: Partial<Pick<Parameters<typeof CompletionHero>[0], "hasChime" | "isAnimated" | "streakDays" | "wrongAnswers">> = {}) => render(
  <CompletionHero hasChime={hasChime} isAnimated={isAnimated} reaction={CELEBRATE} streakDays={streakDays} wrongAnswers={wrongAnswers}>
    <CompletionStats footnote={null}>
      <CompletionStatCard format="count" label="正解" order={0} suffix=" / 4" tone="correct" value={3} />
    </CompletionStats>
  </CompletionHero>,
)

/**
 * 見出し「全問正解」を名前にした完了の区画を探す
 */
const findSection = () => screen.getByRole("region", { name: "全問正解" })

/**
 * 札の数える途中の値を描く方（読み上げない方）の文字
 */
const readShownValue = (): string | null => screen.getAllByRole("definition")[0].querySelector("[aria-hidden]")?.textContent ?? null

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance", "requestAnimationFrame", "cancelAnimationFrame"] })
  stubReducedMotion(false)
  playChime.mockClear()
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe("CompletionHero", () => {
  describe("正常系", () => {
    it("動かすときは、出した直後は札を 0 から数え、動きを止める印が無い", () => {
      renderHero()

      expect(findSection().hasAttribute("data-completion-still")).toBe(false)
      expect(readShownValue()).toBe("0 / 4")
    })

    it("画面のどこかを押すと、その時点で最後の状態にする（札は最後の値）", () => {
      renderHero()

      act(() => {
        fireEvent.pointerDown(window)
      })

      expect(findSection().hasAttribute("data-completion-still")).toBe(true)
      expect(readShownValue()).toBe("3 / 4")
    })

    it("キーを押しても最後の状態にする", () => {
      renderHero()

      act(() => {
        fireEvent.keyDown(window, { key: "Tab" })
      })

      expect(findSection().hasAttribute("data-completion-still")).toBe(true)
    })

    it("1.5 秒たつと最後の状態にする", () => {
      renderHero()

      act(() => vi.advanceTimersByTime(1499))
      expect(findSection().hasAttribute("data-completion-still")).toBe(false)
      act(() => vi.advanceTimersByTime(1))
      expect(findSection().hasAttribute("data-completion-still")).toBe(true)
    })

    it("hasChime のときは、ルミが出終わる 420ms に 1 音だけ鳴らす", () => {
      renderHero({ hasChime: true })

      act(() => vi.advanceTimersByTime(419))
      expect(playChime).not.toHaveBeenCalled()
      act(() => vi.advanceTimersByTime(2000))
      expect(playChime).toHaveBeenCalledTimes(1)
    })

    it("出した直後に見出しにフォーカスを移す", () => {
      renderHero()

      expect(document.activeElement).toBe(screen.getByRole("heading", { name: "全問正解" }))
    })

    it("その日の最初の学習なら連続日数を出す", () => {
      renderHero({ streakDays: 5 })

      expect(screen.getByText("連続 5 日目")).toBeTruthy()
    })

    it("wrongAnswers を渡すと「間違えた N 問の解説を見る」を出し、押すと onShow を呼ぶ", () => {
      const onShow = vi.fn()
      renderHero({ wrongAnswers: { count: 3, onShow } })

      fireEvent.click(screen.getByRole("button", { name: "間違えた 3 問の解説を見る" }))

      expect(onShow).toHaveBeenCalledTimes(1)
    })
  })

  describe("異常系", () => {
    it("動かさないとき（開き直した結果）は、最初から最後の状態で、札は最後の値、音も鳴らさない", () => {
      renderHero({ hasChime: true, isAnimated: false })

      act(() => vi.advanceTimersByTime(2000))

      expect(findSection().hasAttribute("data-completion-still")).toBe(true)
      expect(readShownValue()).toBe("3 / 4")
      expect(playChime).not.toHaveBeenCalled()
    })

    it("hasChime でなければ鳴らさない", () => {
      renderHero()

      act(() => vi.advanceTimersByTime(2000))

      expect(playChime).not.toHaveBeenCalled()
    })

    it("連続日数が null（その日 2 回目）と wrongAnswers が null なら、どちらも出さない", () => {
      renderHero()

      expect(screen.queryByText(/連続 \d+ 日目/)).toBeNull()
      expect(screen.queryByRole("button", { name: /間違えた/ })).toBeNull()
    })
  })
})
