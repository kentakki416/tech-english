import { lightStreakChip } from "@/components/features/streak/light-streak-chip"

const LIGHTING_CLASS = "motion-safe:animate-streak-lamp-light"

/**
 * 明かりの点（印の付いた span）を 1 つ持つ札を作る。点を付けないときは hasLamp を false にする
 */
const buildChip = (hasLamp = true) => {
  const chip = document.createElement("button")
  chip.innerHTML = hasLamp ? "<span data-streak-hud-lamp></span><span>4</span>" : "<span>4</span>"
  return chip
}

describe("lightStreakChip", () => {
  describe("正常系", () => {
    it("札の明かりの点に灯る動きのクラスを付け、動き終わったら外す", () => {
      const chip = buildChip()
      const lamp = chip.querySelector("[data-streak-hud-lamp]")

      lightStreakChip(chip)
      expect(lamp?.classList.contains(LIGHTING_CLASS)).toBe(true)

      lamp?.dispatchEvent(new Event("animationend"))
      expect(lamp?.classList.contains(LIGHTING_CLASS)).toBe(false)
    })
  })

  describe("異常系", () => {
    it("札に明かりの点が無ければ何もしない", () => {
      const chip = buildChip(false)

      lightStreakChip(chip)

      expect(chip.querySelector("[class*=\"animate-streak-lamp-light\"]")).toBeNull()
    })
  })
})
