import { render, screen } from "@testing-library/react"

import { Wordmark } from "@/components/ui/Wordmark"

describe("Wordmark", () => {
  describe("正常系", () => {
    it("文字を隠す形でも、リンクの名前は「tech-english」のまま", () => {
      render(<Wordmark isTextHidden />)

      expect(screen.getByRole("link", { name: "tech-english" }).getAttribute("href")).toBe("/")
    })
  })
})
