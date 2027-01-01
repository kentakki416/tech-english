import { render } from "@testing-library/react"

import { LIGHT_BURST_MAX_DELAY_MS, LightBurst } from "@/components/features/path/LightBurst"

const animate = vi.fn()

/**
 * 動きを減らす設定かどうか（matches）を返す matchMedia に差し替える
 */
const stubReducedMotion = (matches: boolean) => {
  vi.stubGlobal("matchMedia", (query: string) => ({ addEventListener: () => undefined, matches, media: query, removeEventListener: () => undefined }))
}

/**
 * 飛ばした粒 1 つの、最も遠くへ飛んだときの位置（x・y）を、animate に渡した keyframes から読む
 */
const readFarthestPoint = (callIndex: number) => {
  const transform = String((animate.mock.calls[callIndex][0] as Keyframe[])[2].transform)
  const [x, y] = [...transform.matchAll(/(-?[\d.]+)px/g)].map(match => Number(match[1]))
  return { x, y }
}

beforeEach(() => {
  animate.mockClear()
  Element.prototype.animate = animate
  stubReducedMotion(false)
})

afterEach(() => {
  Reflect.deleteProperty(Element.prototype, "animate")
  vi.unstubAllGlobals()
})

describe("LightBurst", () => {
  describe("正常系", () => {
    it("count と durationMs を渡すと、その数の粒をその長さで飛ばし、全周に同じ角度ずつ並べる", () => {
      const { container } = render(<LightBurst count={6} durationMs={480} isPlaying scale={0.3} />)

      expect(container.querySelectorAll("i")).toHaveLength(6)
      expect(animate).toHaveBeenCalledTimes(6)
      expect(animate.mock.calls.every(([, options]) => (options as KeyframeAnimationOptions).duration === 480)).toBe(true)
      // 1 つ目は真上から 10 度右、4 つ目はその反対（180 度回った向き）へ飛ぶ
      const first = readFarthestPoint(0)
      const fourth = readFarthestPoint(3)
      expect(Math.sign(first.x)).toBe(1)
      expect(Math.sign(first.y)).toBe(-1)
      expect(Math.sign(fourth.x)).toBe(-1)
      expect(Math.sign(fourth.y)).toBe(1)
    })

    it("粒は遅れ 0・最大の半分・最大（LIGHT_BURST_MAX_DELAY_MS）を順に使い、delayMs はその遅れに足す", () => {
      render(<LightBurst count={6} delayMs={100} durationMs={480} isPlaying scale={0.3} />)

      const particleDelays = animate.mock.calls.map(([, options]) => (options as KeyframeAnimationOptions).delay)
      expect(LIGHT_BURST_MAX_DELAY_MS).toBe(80)
      expect(particleDelays).toEqual([100, 140, 180, 100, 140, 180])
    })

    it("count と durationMs を渡さなければ、18 の粒を 1 秒で飛ばす", () => {
      const { container } = render(<LightBurst isPlaying scale={1} />)

      expect(container.querySelectorAll("i")).toHaveLength(18)
      expect((animate.mock.calls[0][1] as KeyframeAnimationOptions).duration).toBe(1000)
    })
  })

  describe("異常系", () => {
    it("動きを減らす設定では粒を出さない", () => {
      stubReducedMotion(true)
      const { container } = render(<LightBurst count={6} durationMs={480} isPlaying scale={0.3} />)

      expect(container.querySelectorAll("i")).toHaveLength(0)
    })

    it("isPlaying でなければ粒を出さない", () => {
      const { container } = render(<LightBurst count={6} durationMs={480} isPlaying={false} scale={0.3} />)

      expect(container.querySelectorAll("i")).toHaveLength(0)
    })
  })
})
