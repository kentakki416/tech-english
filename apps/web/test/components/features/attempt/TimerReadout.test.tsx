import { render, screen } from "@testing-library/react"
import { renderToStaticMarkup } from "react-dom/server"

import { TimerReadout } from "@/components/features/attempt/TimerReadout"

describe("TimerReadout", () => {
  describe("正常系", () => {
    it("残りが 20% より多いときは「残り」と残り時間を出し、何も知らせない", () => {
      render(<TimerReadout isPending={false} remainingSeconds={300} timeLimitSeconds={360} />)

      expect(screen.getByRole("timer").textContent).toBe("残り5:00")
      expect(screen.getByRole("status").textContent).toBe("")
    })

    it("残りが 20% 以下になったら、色のほかに「残りわずか」の文字と読み上げでも伝える", () => {
      render(<TimerReadout isPending={false} remainingSeconds={39} timeLimitSeconds={360} />)

      expect(screen.getByRole("timer").textContent).toBe("残りわずか0:39")
      expect(screen.getByRole("status").textContent).toBe("残り時間がわずかです")
    })

    it("最初から残りわずかで描くときも、知らせの領域は空で作り、描いた後に文を入れる", () => {
      const html = renderToStaticMarkup(<TimerReadout isPending={false} remainingSeconds={39} timeLimitSeconds={360} />)

      expect(html).toContain("<span class=\"sr-only\" role=\"status\"></span>")
    })

    it("通常から残りわずかに変わったら、知らせの領域に文を入れる", () => {
      const { rerender } = render(<TimerReadout isPending={false} remainingSeconds={73} timeLimitSeconds={360} />)
      expect(screen.getByRole("status").textContent).toBe("")

      rerender(<TimerReadout isPending={false} remainingSeconds={72} timeLimitSeconds={360} />)

      expect(screen.getByRole("status").textContent).toBe("残り時間がわずかです")
    })

    it("制限時間を過ぎたら「超過」と過ぎた時間を出す", () => {
      render(<TimerReadout isPending={false} remainingSeconds={-5} timeLimitSeconds={360} />)

      expect(screen.getByRole("timer").textContent).toBe("超過+0:05")
      expect(screen.getByRole("status").textContent).toBe("")
    })
  })
})
