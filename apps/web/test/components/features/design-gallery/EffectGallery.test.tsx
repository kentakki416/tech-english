import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { EFFECT_SAMPLES } from "@/components/features/design-gallery/effect-samples"
import { EffectGallery } from "@/components/features/design-gallery/EffectGallery"

/**
 * jsdom は matchMedia を持たない。数え上げは動きを減らす設定を読むので、減らさない設定として置く
 */
beforeEach(() => {
  vi.stubGlobal("matchMedia", (query: string) => ({
    addEventListener: () => undefined,
    matches: false,
    media: query,
    removeEventListener: () => undefined,
  }))
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe("EffectGallery", () => {
  describe("正常系", () => {
    it("一覧の部品ごとに、名前で読み上げる「もう一度」を出す", () => {
      render(<EffectGallery />)

      for (const sample of EFFECT_SAMPLES) {
        expect(screen.getByRole("heading", { name: sample.title })).toBeTruthy()
        expect(screen.getByRole("button", { name: `もう一度：${sample.title}` })).toBeTruthy()
      }
    })

    it("「もう一度」を押すと、その部品だけを作り直す", async () => {
      const user = userEvent.setup()
      render(<EffectGallery />)
      const [first, second] = EFFECT_SAMPLES
      const firstHeading = screen.getByRole("heading", { name: first.title })
      const firstSample = firstHeading.closest("li")?.querySelector("dl")
      const secondSample = screen.getByRole("heading", { name: second.title }).closest("li")?.querySelector("dl")

      await user.click(screen.getByRole("button", { name: `もう一度：${first.title}` }))

      expect(firstHeading.closest("li")?.querySelector("dl")).not.toBe(firstSample)
      expect(screen.getByRole("heading", { name: second.title }).closest("li")?.querySelector("dl")).toBe(secondSample)
    })
  })
})
