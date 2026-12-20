import { render, screen, within } from "@testing-library/react"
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

    it.each(EFFECT_SAMPLES.map(sample => sample.title))("「もう一度：%s」を押すと、その部品だけを作り直す", async (title) => {
      const user = userEvent.setup()
      render(<EffectGallery />)
      const samplesBefore = EFFECT_SAMPLES.map(sample => screen.getByRole("group", { name: sample.title }))

      await user.click(screen.getByRole("button", { name: `もう一度：${title}` }))

      for (const [index, sample] of EFFECT_SAMPLES.entries()) {
        const isRebuilt = screen.getByRole("group", { name: sample.title }) !== samplesBefore[index]
        expect(isRebuilt).toBe(sample.title === title)
      }
    })

    it.each([
      { heading: "全問正解", title: "完了の区画（全問正解）" },
      { heading: "よく読めました", title: "完了の区画（半分以上）" },
      { heading: "おつかれさまでした", title: "完了の区画（半分未満）" },
    ])("$title は、正解の数に合った見出しの区画を、focus の移らない inert の中に出す", ({ heading, title }) => {
      render(<EffectGallery />)

      const completionHeading = within(screen.getByRole("group", { name: title })).getByRole("heading", { level: 2, name: heading })
      expect(completionHeading.closest("[inert]")).not.toBeNull()
    })
  })
})
