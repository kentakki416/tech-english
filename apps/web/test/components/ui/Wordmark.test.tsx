import { render, screen } from "@testing-library/react"

import { Wordmark } from "@/components/ui/Wordmark"

describe("Wordmark", () => {
  describe("正常系", () => {
    it("狭い幅で文字を隠す形でも、リンクの名前は「tech-english」のまま", () => {
      render(<Wordmark isTextHiddenWhenNarrow />)

      expect(screen.getByRole("link", { name: "tech-english" }).getAttribute("href")).toBe("/")
    })
  })
})
