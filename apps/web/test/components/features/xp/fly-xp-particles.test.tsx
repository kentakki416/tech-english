import { bumpXpChip, flyXpParticles, isElementCenterVisible } from "@/components/features/xp/fly-xp-particles"
import { XP_FLIGHT_PARTICLE_COUNT, XP_FLIGHT_PARTICLE_MS, XP_LANDING_BUMP_MS } from "@/features/xp/xp-flight"

type AnimateCall = {
  animation: { onfinish: (() => void) | null }
  keyframes: Keyframe[]
  options: KeyframeAnimationOptions
  target: Element
}

const animateCalls: AnimateCall[] = []

/**
 * 画面の上の位置（左上と大きさ）だけを持つ要素を作って body に足す
 */
const buildPlacedElement = ({ height, left, top, width }: { height: number, left: number, top: number, width: number }): HTMLElement => {
  const element = document.createElement("span")
  element.getBoundingClientRect = () => ({ bottom: top + height, height, left, right: left + width, toJSON: () => ({}), top, width, x: left, y: top })
  document.body.append(element)
  return element
}

/**
 * body に足された粒（i 要素）を返す
 */
const queryParticles = (): HTMLElement[] => [...document.querySelectorAll<HTMLElement>("body > i")]

// jsdom に Web Animations が無いので、終わらない動きに差し替え、作った動き（どの要素に・どの keyframes で・どの時刻で）を記録する
beforeEach(() => {
  animateCalls.length = 0
  Object.defineProperty(Element.prototype, "animate", {
    configurable: true,
    value: function (this: Element, keyframes: Keyframe[], options: KeyframeAnimationOptions) {
      const animation: AnimateCall["animation"] = { onfinish: null }
      animateCalls.push({ animation, keyframes, options, target: this })
      return animation
    },
  })
})

afterEach(() => {
  Reflect.deleteProperty(Element.prototype, "animate")
  Reflect.deleteProperty(document, "elementFromPoint")
  document.body.replaceChildren()
})

describe("flyXpParticles", () => {
  describe("正常系", () => {
    it("得た XP の数の中心に粒を 5 つ置いて 20ms ずつずらして札の中心へ飛ばし、最後の粒が着いたら粒を消して onLand を呼ぶ", () => {
      const from = buildPlacedElement({ height: 20, left: 100, top: 300, width: 40 })
      const to = buildPlacedElement({ height: 36, left: 250, top: 10, width: 60 })
      const onLand = vi.fn()

      flyXpParticles({ from, onLand, to })

      expect(queryParticles().map(particle => [particle.style.left, particle.style.top])).toEqual(Array.from({ length: XP_FLIGHT_PARTICLE_COUNT }, () => ["120px", "310px"]))
      expect(animateCalls.map(call => call.keyframes.at(-1)?.transform)).toEqual(Array.from({ length: XP_FLIGHT_PARTICLE_COUNT }, () => "translate(160px, -282px) scale(0.6)"))
      expect(animateCalls.map(call => call.options)).toEqual([0, 20, 40, 60, 80].map(delay => ({ delay, duration: XP_FLIGHT_PARTICLE_MS, fill: "both" })))
      expect(onLand).not.toHaveBeenCalled()

      animateCalls.at(-1)?.animation.onfinish?.()

      expect(queryParticles()).toEqual([])
      expect(onLand).toHaveBeenCalledTimes(1)
    })
  })

  describe("異常系", () => {
    it("返した関数で途中で止めると、粒を消し、最後の粒が着いたときの onLand を外す", () => {
      const from = buildPlacedElement({ height: 20, left: 100, top: 300, width: 40 })
      const to = buildPlacedElement({ height: 36, left: 250, top: 10, width: 60 })
      const onLand = vi.fn()

      const cancelFlight = flyXpParticles({ from, onLand, to })
      cancelFlight()

      expect(queryParticles()).toEqual([])
      expect(animateCalls.at(-1)?.animation.onfinish).toBeNull()
      expect(onLand).not.toHaveBeenCalled()
    })
  })
})

describe("bumpXpChip", () => {
  describe("正常系", () => {
    it("札を 1.14 倍までふくらませて、180ms で元の大きさに戻す", () => {
      const chip = buildPlacedElement({ height: 36, left: 250, top: 10, width: 60 })

      bumpXpChip(chip)

      expect(animateCalls.map(({ keyframes, options, target }) => ({ keyframes, options, target }))).toEqual([{
        keyframes: [{ transform: "scale(1)" }, { offset: 0.35, transform: "scale(1.14)" }, { transform: "scale(1)" }],
        options: { duration: XP_LANDING_BUMP_MS, easing: "ease-out" },
        target: chip,
      }])
    })
  })
})

describe("isElementCenterVisible", () => {
  describe("正常系", () => {
    it("要素の中心の点にある一番上の要素が、要素の中のものなら true", () => {
      const element = buildPlacedElement({ height: 20, left: 100, top: 300, width: 40 })
      const child = document.createElement("span")
      element.append(child)
      const elementFromPoint = vi.fn(() => child)
      document.elementFromPoint = elementFromPoint

      expect(isElementCenterVisible(element)).toBe(true)
      expect(elementFromPoint).toHaveBeenCalledWith(120, 310)
    })
  })

  describe("異常系", () => {
    it("中心の点にある一番上の要素がほかの要素（張り付く区画など）なら false", () => {
      const element = buildPlacedElement({ height: 20, left: 100, top: 300, width: 40 })
      const stickyBar = buildPlacedElement({ height: 80, left: 0, top: 280, width: 375 })
      document.elementFromPoint = () => stickyBar

      expect(isElementCenterVisible(element)).toBe(false)
    })

    it("中心が窓の外にあって点に要素が無ければ false", () => {
      const element = buildPlacedElement({ height: 20, left: 100, top: 900, width: 40 })
      document.elementFromPoint = () => null

      expect(isElementCenterVisible(element)).toBe(false)
    })
  })
})
