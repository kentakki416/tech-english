import { act, fireEvent, render, screen } from "@testing-library/react"
import { type ComponentProps, useState } from "react"

import { ReadAloudBar } from "@/components/features/read-aloud/ReadAloudBar"
import { PARAGRAPH_PLAYBACK_UPSELL, type ProUpsell } from "@/features/plan/pro-upsell"

import { notifyVisibleRatios, stubIntersectionObserver } from "../../../helpers/fake-intersection-observer"

const { trackEvent } = vi.hoisted(() => ({ trackEvent: vi.fn() }))

vi.mock("@/libs/event-tracker", () => ({ trackEvent }))

/**
 * 開いている Pro の案内を自分で持ち、読み上げのバーを描く。initialUpsell は最初から開いている案内
 */
function ReadAloudBarHarness({ initialUpsell = null, ...props }: Partial<ComponentProps<typeof ReadAloudBar>> & { initialUpsell?: ProUpsell | null }) {
  const [upsell, setUpsell] = useState<ProUpsell | null>(initialUpsell)
  return (
    <ReadAloudBar
      availability="ready"
      blocks={[]}
      canChangeRate={false}
      isShortcutVisible={false}
      playback={null}
      progress={0}
      rate={1}
      upsell={upsell}
      onRateChange={vi.fn()}
      onStop={vi.fn()}
      onToggle={vi.fn()}
      onUpsellChange={setUpsell}
      {...props}
    />
  )
}

beforeEach(() => {
  stubIntersectionObserver()
  vi.spyOn(document, "visibilityState", "get").mockReturnValue("visible")
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  trackEvent.mockReset()
})

describe("ReadAloudBar", () => {
  describe("正常系", () => {
    it("速さを変えられるときは、速度のメニューを開く", () => {
      const onRateChange = vi.fn()
      render(<ReadAloudBarHarness canChangeRate onRateChange={onRateChange} rate={1} />)

      fireEvent.click(screen.getByRole("button", { name: "再生速度 1 倍" }))
      fireEvent.click(screen.getByRole("menuitemradio", { name: "1.25x" }))

      expect(onRateChange).toHaveBeenCalledWith(1.25)
      expect(screen.queryByRole("link", { name: "Pro プランを見る" })).toBeNull()
    })

    it("速さを変えられないときは、速度のボタンで Pro の案内を開き、閉じるで消す", () => {
      render(<ReadAloudBarHarness />)

      fireEvent.click(screen.getByRole("button", { name: "再生速度 1 倍。速さの変更は Pro" }))

      expect(screen.queryByRole("menu")).toBeNull()
      expect(screen.getByText("Pro なら、読み上げの速さを変えられます")).toBeTruthy()
      expect(screen.getByRole("link", { name: "Pro プランを見る" }).getAttribute("href")).toBe("/settings/plan?from=playback_rate")

      fireEvent.click(screen.getByRole("button", { name: "閉じる" }))
      expect(screen.queryByText("Pro なら、読み上げの速さを変えられます")).toBeNull()
    })

    it("吹き出しの Pro の案内が画面の外にある間は upsell_impression を送らず、半分以上が 1 秒以上画面に入ったら 1 回だけ送る", () => {
      vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] })
      render(<ReadAloudBarHarness />)
      fireEvent.click(screen.getByRole("button", { name: "再生速度 1 倍。速さの変更は Pro" }))

      notifyVisibleRatios(0)
      act(() => vi.advanceTimersByTime(5000))
      expect(trackEvent).not.toHaveBeenCalled()

      notifyVisibleRatios(0.5)
      act(() => vi.advanceTimersByTime(1000))
      notifyVisibleRatios(0)
      notifyVisibleRatios(1)
      act(() => vi.advanceTimersByTime(5000))

      expect(trackEvent.mock.calls).toEqual([[{ name: "upsell_impression", properties: { feature: "can_change_playback_rate", surface: "playback_rate" } }]])
    })

    it("外から開いた案内（段落ごとの再生）も、バーの上に出す。Esc で消す", () => {
      render(<ReadAloudBarHarness initialUpsell={PARAGRAPH_PLAYBACK_UPSELL} />)

      expect(screen.getByText("Pro なら、段落ごとに読み上げられます")).toBeTruthy()

      fireEvent.keyDown(window, { key: "Escape" })
      expect(screen.queryByText("Pro なら、段落ごとに読み上げられます")).toBeNull()
    })

    it.each([
      ["閉じるボタン", () => fireEvent.click(screen.getByRole("button", { name: "閉じる" }))],
      ["Esc", () => fireEvent.keyDown(window, { key: "Escape" })],
    ])("案内を開くと吹き出しにフォーカスを移し、%sで閉じると速度のボタンへフォーカスを戻す", (_label, close) => {
      render(<ReadAloudBarHarness />)
      const speedButton = screen.getByRole("button", { name: "再生速度 1 倍。速さの変更は Pro" })
      speedButton.focus()

      fireEvent.click(speedButton)
      expect(document.activeElement?.contains(screen.getByRole("link", { name: "Pro プランを見る" }))).toBe(true)
      close()

      expect(screen.queryByRole("link", { name: "Pro プランを見る" })).toBeNull()
      expect(document.activeElement).toBe(speedButton)
    })

    it("吹き出しの外を押して閉じたときは、フォーカスを速度のボタンへ戻さない", () => {
      render(<><button type="button">本文</button><ReadAloudBarHarness /></>)
      const speedButton = screen.getByRole("button", { name: "再生速度 1 倍。速さの変更は Pro" })
      speedButton.focus()
      fireEvent.click(speedButton)

      const outside = screen.getByRole("button", { name: "本文" })
      outside.focus()
      fireEvent.mouseDown(outside)

      expect(screen.queryByRole("link", { name: "Pro プランを見る" })).toBeNull()
      expect(document.activeElement).toBe(outside)
    })
  })
})
