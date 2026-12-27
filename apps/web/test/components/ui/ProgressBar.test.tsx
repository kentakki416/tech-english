import { render, screen } from "@testing-library/react"

import { ProgressBar } from "@/components/ui/ProgressBar"

/**
 * 着く先の受け皿（読み上げから外した span）の、黄緑に灯る層を返す
 */
const findGoalLight = (container: HTMLElement): Element | null => container.querySelector("span[aria-hidden]")?.firstElementChild ?? null

/**
 * 受け皿から散らす光の粒の数を数える
 */
const countGoalSparks = (container: HTMLElement): number => container.querySelectorAll(".motion-safe\\:animate-completion-spark").length

describe("ProgressBar", () => {
  describe("正常系", () => {
    it("読み上げのラベルと今の % を持つ", () => {
      render(<ProgressBar label="今週の目標" value={0.5} />)

      const bar = screen.getByRole("progressbar", { name: "今週の目標" })
      expect(bar.getAttribute("aria-valuenow")).toBe("50")
      expect(bar.getAttribute("aria-valuemin")).toBe("0")
      expect(bar.getAttribute("aria-valuemax")).toBe("100")
    })

    it("着く先の印を置いても、読み上げるのは進みのバーの名前と % だけで、印は読み上げない", () => {
      render(<ProgressBar goal={{ icon: <svg aria-label="星" role="img" /> }} label="週の目標の進み" value={1} />)

      expect(screen.getByRole("progressbar", { name: "週の目標の進み" }).getAttribute("aria-valuenow")).toBe("100")
      expect(screen.queryByRole("img", { name: "星" })).toBeNull()
    })

    it("1 に届くと受け皿の灯る層を出す", () => {
      const { container } = render(<ProgressBar goal={{ icon: <svg /> }} label="週の目標の進み" value={1} />)

      expect(findGoalLight(container)?.classList.contains("opacity-0")).toBe(false)
    })

    it("丸めると 100% になる値でも、1 に届くまでは 99% で止め、受け皿を灯さない", () => {
      const { container } = render(<ProgressBar goal={{ icon: <svg /> }} label="週の目標の進み" value={209 / 210} />)

      expect(screen.getByRole("progressbar", { name: "週の目標の進み" }).getAttribute("aria-valuenow")).toBe("99")
      expect(findGoalLight(container)?.classList.contains("opacity-0")).toBe(true)
    })

    it("着いた瞬間（isBursting）に 1 に届いていれば、受け皿から光の粒を 6 つ散らす", () => {
      const { container } = render(<ProgressBar goal={{ icon: <svg />, isBursting: true }} label="ユニット 1 の進み具合" value={1} />)

      expect(countGoalSparks(container)).toBe(6)
    })

    it("isBursting でも 1 に届いていなければ、光の粒を出さない", () => {
      const { container } = render(<ProgressBar goal={{ icon: <svg />, isBursting: true }} label="ユニット 1 の進み具合" value={0.8} />)

      expect(countGoalSparks(container)).toBe(0)
    })

    it("値が 0 のときは棒を見せず、0 より大きくなると見せる", () => {
      render(
        <>
          <ProgressBar label="空の進み" value={0} />
          <ProgressBar label="途中の進み" value={0.4} />
        </>,
      )

      expect(screen.getByRole("progressbar", { name: "空の進み" }).firstElementChild?.classList.contains("opacity-0")).toBe(true)
      expect(screen.getByRole("progressbar", { name: "途中の進み" }).firstElementChild?.classList.contains("opacity-0")).toBe(false)
    })
  })
})
