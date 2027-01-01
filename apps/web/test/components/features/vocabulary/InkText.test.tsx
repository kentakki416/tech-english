import { render, screen } from "@testing-library/react"

import { InkText } from "@/components/features/vocabulary/InkText"

describe("InkText", () => {
  describe("正常系", () => {
    it("空白を含むコードは箱ごと次の行へ送れるよう inline-block で包み、空白の無いコードは包まない", () => {
      render(<p><InkText text="— Run `fastapi dev` with `uvicorn` より" /></p>)

      expect(screen.getByText("fastapi dev").parentElement?.className.split(" ")).toEqual(expect.arrayContaining(["inline-block", "max-w-full"]))
      expect(screen.getByText("uvicorn").parentElement?.tagName).toBe("P")
    })
  })
})
