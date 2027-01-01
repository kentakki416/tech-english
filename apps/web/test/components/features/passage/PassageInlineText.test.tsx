import { render, screen } from "@testing-library/react"

import { PassageInlineText } from "@/components/features/passage/PassageInlineText"

describe("PassageInlineText", () => {
  describe("正常系", () => {
    it("空白を含むコードは、直後の句読点ごと inline-block の箱に入れ、空白の無いコードは箱に入れない", () => {
      render(<p><PassageInlineText text="When `i = 2047` is updated to `i = 2048`, the `INSERT` fails." /></p>)

      const spacedCodeBoxes = screen.getAllByText(/^i = 204[78]$/).map(code => code.parentElement)
      expect(spacedCodeBoxes.map(box => box?.className.split(" "))).toEqual([
        expect.arrayContaining(["inline-block", "max-w-full"]),
        expect.arrayContaining(["inline-block", "max-w-full"]),
      ])
      expect(spacedCodeBoxes.map(box => box?.textContent)).toEqual(["i = 2047", "i = 2048,"])
      expect(screen.getByText("INSERT").parentElement?.tagName).toBe("P")
    })
  })
})
