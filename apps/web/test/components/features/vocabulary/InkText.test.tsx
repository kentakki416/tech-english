import { render, screen } from "@testing-library/react"

import { InkText } from "@/components/features/vocabulary/InkText"

describe("InkText", () => {
  describe("正常系", () => {
    it("空白を含むコードも空白の無いコードも、直後の句読点ごと箱ごと次の行へ送れる行の幅までの inline-block で包む", () => {
      render(<p><InkText text="— Run `fastapi dev` with `create-vue`. より" /></p>)

      expect(screen.getByText("fastapi dev").parentElement?.className.split(" ")).toEqual(expect.arrayContaining(["inline-block", "max-w-full", "break-words"]))
      const wordCodeBox = screen.getByText("create-vue").parentElement
      expect(wordCodeBox?.className.split(" ")).toEqual(expect.arrayContaining(["inline-block", "max-w-full", "break-words"]))
      expect(wordCodeBox?.textContent).toBe("create-vue.")
    })
  })
})
