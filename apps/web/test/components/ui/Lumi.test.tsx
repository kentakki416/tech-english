import { render, screen } from "@testing-library/react"

import { EmptyStateLumi, Lumi } from "@/components/ui/Lumi"
import { LUMI_POSES } from "@/components/ui/lumi-poses"

/**
 * jsdom は Tailwind の CSS を当てないので、reduced motion で止まるかは動きのクラスが motion-safe: の変種かどうかで確かめる
 */
const findAnimationClasses = (element: HTMLElement): string[] => [...element.classList].filter(token => token.includes("animate-"))

describe("Lumi", () => {
  describe("正常系", () => {
    it("alt を渡さなければ、飾りとして読み上げから外れる", () => {
      render(<Lumi pose="read" size={120} />)

      expect(screen.queryByRole("img")).toBeNull()
      expect(screen.getByRole("presentation").getAttribute("alt")).toBe("")
    })

    it("alt を渡すと、その名前の画像として読み上げる", () => {
      render(<Lumi alt="本を読むルミ" pose="read" size={120} />)

      expect(screen.getByRole("img", { name: "本を読むルミ" })).toBeTruthy()
    })

    it.each(LUMI_POSES)("%s は静止画の lumi-{ポーズ}.svg を指す", (pose) => {
      render(<Lumi pose={pose} size={120} />)

      expect(screen.getByRole("presentation").getAttribute("src")).toBe(`/characters/lumi/lumi-${pose}.svg`)
    })

    it("isEager でなければ遅れて読み込み、読み込む前から大きさの分の場所を取る", () => {
      render(<Lumi pose="idle" size={96} />)

      const image = screen.getByRole("presentation")
      expect(image.getAttribute("loading")).toBe("lazy")
      expect([image.getAttribute("width"), image.getAttribute("height")]).toEqual(["96", "96"])
    })

    it("isEager のときは遅らせずに読み込む", () => {
      render(<Lumi isEager pose="idle" size={96} />)

      expect(screen.getByRole("presentation").getAttribute("loading")).toBe("eager")
    })

    it("空の状態のルミは、遅らせずに読み込み、飾りとして読み上げから外れる", () => {
      render(<EmptyStateLumi pose="think" />)

      const image = screen.getByRole("presentation")
      expect(image.getAttribute("src")).toBe("/characters/lumi/lumi-think.svg")
      expect(image.getAttribute("loading")).toBe("eager")
    })

    it("isFloating の揺れは motion-safe: の変種にだけ付け、reduced motion では動かさない", () => {
      render(<Lumi isFloating pose="idle" size={96} />)

      const animations = findAnimationClasses(screen.getByRole("presentation"))
      expect(animations.length).toBeGreaterThan(0)
      expect(animations.filter(token => !token.startsWith("motion-safe:"))).toEqual([])
    })

    it("isFloating でなければ動かさない", () => {
      render(<Lumi pose="idle" size={96} />)

      expect(findAnimationClasses(screen.getByRole("presentation"))).toEqual([])
    })
  })
})
