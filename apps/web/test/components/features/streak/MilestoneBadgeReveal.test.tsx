import { fireEvent, render, screen } from "@testing-library/react"

import { MilestoneBadgeReveal } from "@/components/features/streak/MilestoneBadgeReveal"

vi.mock("@/components/features/path/LightBurst", () => ({
  LightBurst: ({ isPlaying }: { isPlaying: boolean }) => <span data-is-playing={String(isPlaying)} data-testid="light-burst" />,
}))

/**
 * 奥へずらして置いた要素（厚みの円と裏の面）の数を返す
 */
const countDepthLayers = (container: HTMLElement): number => container.querySelectorAll("[style*=\"translate3d\"]").length

/**
 * 回る要素（badge-spin を付けた要素）を返す。無ければ null
 */
const findSpinningElement = (container: HTMLElement): Element | null => container.querySelector("[class*=\"animate-badge-spin\"]")

/**
 * element に animationName の動きが終わった event を、animationend と webkitAnimationEnd の両方で送る
 */
const dispatchAnimationEnd = (element: Element, animationName: string) => {
  // jsdom は AnimationEvent を持たず、そのとき React は webkitAnimationEnd を聞くので、両方を送る
  for (const eventName of ["animationend", "webkitAnimationEnd"]) {
    fireEvent(element, Object.assign(new Event(eventName, { bubbles: true }), { animationName }))
  }
}

describe("MilestoneBadgeReveal", () => {
  describe("正常系", () => {
    it("回っている間は、厚みの円 8 枚と裏の面を置き、光の粒を出す", () => {
      const { container } = render(<MilestoneBadgeReveal milestone={7} />)

      expect(countDepthLayers(container)).toBe(9)
      expect(screen.getByTestId("light-burst").dataset.isPlaying).toBe("true")
    })

    it("回る動き（badge-spin）が終わると、厚みの円と裏の面を外す", () => {
      const { container } = render(<MilestoneBadgeReveal milestone={7} />)
      const spinningElement = findSpinningElement(container)
      expect(spinningElement).not.toBeNull()

      dispatchAnimationEnd(spinningElement!, "badge-spin")

      expect(countDepthLayers(container)).toBe(0)
    })

    it("中の動き（数が浮かぶ badge-appear・光の帯の badge-shine）が終わっても、厚みの円と裏の面は外さない", () => {
      const { container } = render(<MilestoneBadgeReveal milestone={7} />)
      const spinningElement = findSpinningElement(container)

      dispatchAnimationEnd(spinningElement!, "badge-appear")
      dispatchAnimationEnd(spinningElement!, "badge-shine")

      expect(countDepthLayers(container)).toBe(9)
    })

    it("isStill のときは、動きのクラスも厚みの円と裏の面も付けずに日数の面を出し、光の粒を止める", () => {
      const { container } = render(<MilestoneBadgeReveal isStill milestone={365} />)

      expect(container.querySelectorAll("[class*=\"animate-badge-\"]")).toHaveLength(0)
      expect(countDepthLayers(container)).toBe(0)
      expect(screen.getByText("365")).toBeTruthy()
      expect(screen.getByTestId("light-burst").dataset.isPlaying).toBe("false")
    })
  })
})
