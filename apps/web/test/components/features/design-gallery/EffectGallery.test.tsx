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
      { heading: "全問正解", score: "全問正解", scoreBefore: "半分未満" },
      { heading: "よく読めました", score: "半分以上", scoreBefore: "全問正解" },
      { heading: "おつかれさまでした", score: "半分未満", scoreBefore: "全問正解" },
    ])("完了の区画で「$scoreBefore」から「$score」に切り替えると、その正解の数の見出しの区画に作り直す", async ({ heading, score, scoreBefore }) => {
      const user = userEvent.setup()
      render(<EffectGallery />)
      const completionSample = within(screen.getByRole("group", { name: "完了の区画（読解の結果）" }))
      await user.click(completionSample.getByRole("button", { name: scoreBefore }))
      const headingBefore = completionSample.getByRole("heading", { level: 2 })

      await user.click(completionSample.getByRole("button", { name: score }))

      const headingAfter = completionSample.getByRole("heading", { level: 2, name: heading })
      expect(headingAfter !== headingBefore).toBe(true)
    })

    it("完了の区画は、描いたときも「もう一度」・正解の数を押したときも、focus を区画の見出しへ移さない", async () => {
      const user = userEvent.setup()
      render(<EffectGallery />)
      expect(document.activeElement).toBe(document.body)

      const replayButton = screen.getByRole("button", { name: "もう一度：完了の区画（読解の結果）" })
      await user.click(replayButton)
      expect(document.activeElement).toBe(replayButton)

      const scoreButton = within(screen.getByRole("group", { name: "正解の数" })).getByRole("button", { name: "半分以上" })
      await user.click(scoreButton)
      expect(document.activeElement).toBe(scoreButton)
    })
  })
})
