import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { SoundEffectSwitch } from "@/components/features/sound-effect/SoundEffectSwitch"
import { SoundEffectToggle } from "@/components/ui/SoundEffectToggle"
import { useSoundEffects } from "@/libs/sound-effects"

/**
 * 解答・単語帳・確認問題の上部バーと同じく、useSoundEffects のオン・オフで効果音のボタンを出す
 */
function TopBarSoundEffectToggle() {
  const sound = useSoundEffects()
  return <SoundEffectToggle isEnabled={sound.isEnabled} showsLabel={false} onToggle={sound.toggleSoundEnabled} />
}

describe("SoundEffectSwitch", () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  describe("正常系", () => {
    it("効果音を切っていなければ、「効果音を鳴らす」のスイッチをオンで出す", () => {
      render(<SoundEffectSwitch />)

      expect(screen.getByRole<HTMLInputElement>("switch", { name: "効果音を鳴らす" }).checked).toBe(true)
    })

    it("上部バーで効果音を切ってあれば、スイッチをオフで出す", () => {
      window.localStorage.setItem("tech-english:vocabulary-sound", "off")

      render(<SoundEffectSwitch />)

      expect(screen.getByRole<HTMLInputElement>("switch", { name: "効果音を鳴らす" }).checked).toBe(false)
    })

    it("スイッチを切ると、上部バーの効果音のボタンも切れる", async () => {
      render(
        <>
          <SoundEffectSwitch />
          <TopBarSoundEffectToggle />
        </>,
      )

      await userEvent.click(screen.getByRole("switch", { name: "効果音を鳴らす" }))

      expect(screen.getByRole<HTMLInputElement>("switch", { name: "効果音を鳴らす" }).checked).toBe(false)
      expect(screen.getByRole("button", { name: "効果音" }).getAttribute("aria-pressed")).toBe("false")
    })

    it("上部バーの効果音のボタンで入れると、スイッチもオンになる", async () => {
      window.localStorage.setItem("tech-english:vocabulary-sound", "off")
      render(
        <>
          <SoundEffectSwitch />
          <TopBarSoundEffectToggle />
        </>,
      )

      await userEvent.click(screen.getByRole("button", { name: "効果音" }))

      expect(screen.getByRole<HTMLInputElement>("switch", { name: "効果音を鳴らす" }).checked).toBe(true)
    })
  })
})
