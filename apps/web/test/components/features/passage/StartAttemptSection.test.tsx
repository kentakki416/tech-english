import { render, screen } from "@testing-library/react"

import { StartAttemptSection } from "@/components/features/passage/StartAttemptSection"

vi.mock("@/libs/event-tracker", () => ({ trackEvent: vi.fn() }))

const action = vi.fn(async () => ({}))

const NOTICE = <p>「開始する」を押すとタイマーが動きます。</p>

beforeEach(() => {
  /**
   * jsdom は scrollIntoView を持たない
   */
  Element.prototype.scrollIntoView = vi.fn()
})

describe("StartAttemptSection", () => {
  describe("正常系", () => {
    it("開いた時点で 1 日の上限に当たっていれば、説明と開始のボタンの代わりに上限の案内を出し、フォーカスも画面の位置も動かさない", () => {
      render(<StartAttemptSection action={action} barClassName="" isResume={false} notice={NOTICE} reachedDailyLimit={2} />)

      expect(screen.getByRole("heading", { name: "今日の新しい問題は 2 問まで" })).not.toBeNull()
      expect(screen.queryByRole("button", { name: "開始する" })).toBeNull()
      expect(screen.queryByText("「開始する」を押すとタイマーが動きます。")).toBeNull()
      expect(document.activeElement).toBe(document.body)
      expect(Element.prototype.scrollIntoView).not.toHaveBeenCalled()
    })

    it("上限に当たっていなければ、説明と開始のボタンを出す", () => {
      render(<StartAttemptSection action={action} barClassName="" isResume={false} notice={NOTICE} reachedDailyLimit={null} />)

      expect(screen.getByText("「開始する」を押すとタイマーが動きます。")).not.toBeNull()
      expect(screen.getByRole("button", { name: "開始する" })).not.toBeNull()
      expect(screen.queryByRole("heading", { name: "今日の新しい問題は 2 問まで" })).toBeNull()
    })
  })
})
