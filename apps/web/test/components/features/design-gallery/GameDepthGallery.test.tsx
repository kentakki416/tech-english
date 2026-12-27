import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { GAME_DEPTH_SAMPLES } from "@/components/features/design-gallery/game-depth-samples"
import { GameDepthGallery } from "@/components/features/design-gallery/GameDepthGallery"

/**
 * jsdom は matchMedia と Element.animate を持たない。動きを減らさない設定として置き、光の粒（Element.animate）は何もしない形にする
 */
beforeEach(() => {
  vi.stubGlobal("matchMedia", (query: string) => ({
    addEventListener: () => undefined,
    matches: false,
    media: query,
    removeEventListener: () => undefined,
  }))
  Object.defineProperty(Element.prototype, "animate", { configurable: true, value: () => ({ cancel: vi.fn(), finish: vi.fn(), finished: Promise.resolve() }) })
})

afterEach(() => {
  vi.unstubAllGlobals()
  Reflect.deleteProperty(Element.prototype, "animate")
})

describe("GameDepthGallery", () => {
  describe("正常系", () => {
    it("見本ごとに、見出しと、名前で読み上げる「もう一度」を出す", () => {
      render(<GameDepthGallery />)

      for (const sample of GAME_DEPTH_SAMPLES) {
        expect(screen.getByRole("heading", { name: sample.title })).toBeTruthy()
        expect(screen.getByRole("button", { name: `もう一度：${sample.title}` })).toBeTruthy()
      }
    })

    it("立体のボタンの見本は本物のボタンで並べ、押せない見本だけを押せなくする", () => {
      render(<GameDepthGallery />)

      const buttonSamples = within(screen.getByRole("group", { name: "立体のボタン" }))
      expect(buttonSamples.getAllByRole("button").map(button => [button.textContent, button.hasAttribute("disabled")])).toEqual([["始める", false], ["答える", false], ["文法ガイド", false], ["答える", true]])
    })

    it("進みのバーは「1 マス進める」で 5 マスの 1 つずつ進み、右端に着いたら「最初から」で 0 に戻る", async () => {
      const user = userEvent.setup()
      render(<GameDepthGallery />)
      const progressSample = within(screen.getByRole("group", { name: "進みのバー" }))
      const progressBar = progressSample.getByRole("progressbar", { name: "ユニットの進み" })
      expect(progressBar.getAttribute("aria-valuenow")).toBe("20")

      for (const expectedPercent of ["40", "60", "80", "100"]) {
        await user.click(progressSample.getByRole("button", { name: "1 マス進める" }))
        expect(progressBar.getAttribute("aria-valuenow")).toBe(expectedPercent)
      }
      await user.click(progressSample.getByRole("button", { name: "最初から" }))

      expect(progressBar.getAttribute("aria-valuenow")).toBe("0")
      expect(progressSample.getByRole("button", { name: "1 マス進める" })).toBeTruthy()
    })
  })
})
