import { act, render, screen } from "@testing-library/react"

import { CharacterMotionProvider } from "@/components/ui/character-motion"
import { LoadingWait } from "@/components/ui/LoadingWait"

describe("LoadingWait", () => {
  describe("正常系", () => {
    afterEach(() => {
      vi.useRealTimers()
    })

    it("lumi はルミの fly（動く版と、動きを減らす設定の静止画）を、読み上げない飾りとして出す", () => {
      const { container } = render(<LoadingWait placement="card" variant="lumi" />)

      expect(container.querySelector("img")?.getAttribute("src")).toBe("/characters/lumi/lumi-fly-motion.svg")
      expect(container.querySelector("picture > source")?.getAttribute("srcset")).toBe("/characters/lumi/lumi-fly.svg")
      expect(container.querySelector("img")?.closest("[aria-hidden]")).not.toBeNull()
    })

    it("動きを止める設定がオンなら、ルミは浮き沈みせず、静止画だけを出す", () => {
      const { container } = render(
        <CharacterMotionProvider isStopped>
          <LoadingWait placement="card" variant="lumi" />
        </CharacterMotionProvider>,
      )

      expect(container.querySelector("picture")).toBeNull()
      expect(container.querySelector("img")?.getAttribute("src")).toBe("/characters/lumi/lumi-fly.svg")
      expect(container.querySelector(".loading-wait-float")).toBeNull()
    })

    it("lights はルミを出さない", () => {
      const { container } = render(<LoadingWait placement="card" variant="lights" />)

      expect(container.querySelector("img")).toBeNull()
    })

    it("見える文（最初の文と 5 秒からの文）は読み上げず、文は label で替えられる", () => {
      render(<LoadingWait label="カードを用意しています" placement="card" variant="lights" />)

      expect(screen.getByText("カードを用意しています").closest("[aria-hidden]")).not.toBeNull()
      expect(screen.getByText("時間がかかっています").closest("[aria-hidden]")).not.toBeNull()
    })

    it("5 秒と 10 秒で読み上げの文を替える", () => {
      vi.useFakeTimers()
      render(<LoadingWait placement="card" variant="lumi" />)

      expect(screen.getByRole("status").textContent).toBe("")
      act(() => {
        vi.advanceTimersByTime(5000)
      })
      expect(screen.getByRole("status").textContent).toBe("時間がかかっています。もう少しお待ちください")
      act(() => {
        vi.advanceTimersByTime(5000)
      })
      expect(screen.getByRole("status").textContent).toBe("まだ読み込めていません。もう一度読み込むこともできます")
    })

    it("JS が読み込まれる前から待ちの表示が出ていたときは、その分を引いて、見える文と同じ 5 秒・10 秒で読み上げる", () => {
      vi.useFakeTimers()
      Object.defineProperty(HTMLElement.prototype, "getAnimations", { configurable: true, value: () => [{ startTime: 1000 }] })
      Object.defineProperty(document, "timeline", { configurable: true, value: { currentTime: 4000 } })
      try {
        render(<LoadingWait placement="card" variant="lumi" />)

        act(() => {
          vi.advanceTimersByTime(1999)
        })
        expect(screen.getByRole("status").textContent).toBe("")
        act(() => {
          vi.advanceTimersByTime(1)
        })
        expect(screen.getByRole("status").textContent).toBe("時間がかかっています。もう少しお待ちください")
        act(() => {
          vi.advanceTimersByTime(5000)
        })
        expect(screen.getByRole("status").textContent).toBe("まだ読み込めていません。もう一度読み込むこともできます")
      } finally {
        Reflect.deleteProperty(HTMLElement.prototype, "getAnimations")
        Reflect.deleteProperty(document, "timeline")
      }
    })

    it("「もう一度読み込む」は今の URL を開き直すリンク（JS の前でも押せる）", () => {
      render(<LoadingWait placement="spot" variant="lumi" />)

      const link = screen.getByText("もう一度読み込む")
      expect(link.tagName).toBe("A")
      expect(link.getAttribute("href")).toBe("")
    })
  })
})
