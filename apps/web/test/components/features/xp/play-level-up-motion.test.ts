import { playLevelUpMotion } from "@/components/features/xp/play-level-up-motion"
import { LEVEL_RING_FILL_ATTRIBUTE } from "@/components/features/xp/XpChip"
import { LEVEL_UP_ANIMATIONS } from "@/features/xp/level-up-motion"

type AnimateCall = { cancel: ReturnType<typeof vi.fn>, keyframes: Keyframe[], target: Element }

const animateCalls: AnimateCall[] = []

/**
 * 札・光・字の要素を作る
 */
const buildMotionElements = () => ({
  chip: document.createElement("span"),
  glow: document.createElement("span"),
  label: document.createElement("span"),
})

/**
 * レベルの輪に満ちた輪（LEVEL_RING_FILL_ATTRIBUTE の印）を重ねた、ナビの XP の札の代わりを作る。札と満ちた輪を返す
 */
const buildHudChip = () => {
  const hudChip = document.createElement("span")
  const ringFill = document.createElement("span")
  ringFill.setAttribute(LEVEL_RING_FILL_ATTRIBUTE, "")
  hudChip.append(ringFill)
  return { hudChip, ringFill }
}

// jsdom に Web Animations が無いので、どの要素にどの keyframes で動きを作ったかを記録する
beforeEach(() => {
  animateCalls.length = 0
  Object.defineProperty(Element.prototype, "animate", {
    configurable: true,
    value: function (this: Element, keyframes: Keyframe[]) {
      const call = { cancel: vi.fn(), keyframes, target: this }
      animateCalls.push(call)
      return { cancel: call.cancel }
    },
  })
})

afterEach(() => {
  Reflect.deleteProperty(Element.prototype, "animate")
})

describe("playLevelUpMotion", () => {
  describe("正常系", () => {
    it("札・光・字を動かし、ナビの XP の札があればその中の満ちた輪も動かす", () => {
      const { chip, glow, label } = buildMotionElements()
      const { hudChip, ringFill } = buildHudChip()

      playLevelUpMotion({ chip, glow, hudChip, label })

      expect(animateCalls.map(call => [call.target, call.keyframes])).toEqual([
        [chip, LEVEL_UP_ANIMATIONS.chip.keyframes],
        [glow, LEVEL_UP_ANIMATIONS.glow.keyframes],
        [label, LEVEL_UP_ANIMATIONS.label.keyframes],
        [ringFill, LEVEL_UP_ANIMATIONS.ringFill.keyframes],
      ])
    })

    it("返す関数を呼ぶと、作った動きをすべて止める", () => {
      const { chip, glow, label } = buildMotionElements()

      const stopMotion = playLevelUpMotion({ chip, glow, hudChip: buildHudChip().hudChip, label })
      stopMotion()

      expect(animateCalls.every(call => call.cancel.mock.calls.length === 1)).toBe(true)
    })
  })

  describe("異常系", () => {
    it("ナビの XP の札が無い・札に満ちた輪が無いときは、区画の 3 つだけを動かす", () => {
      const { chip, glow, label } = buildMotionElements()

      playLevelUpMotion({ chip, glow, hudChip: null, label })
      playLevelUpMotion({ chip, glow, hudChip: document.createElement("span"), label })

      expect(animateCalls.map(call => call.target)).toEqual([chip, glow, label, chip, glow, label])
    })
  })
})
