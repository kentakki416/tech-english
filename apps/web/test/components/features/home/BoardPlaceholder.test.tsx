import { render, screen } from "@testing-library/react"

import { BoardPlaceholder } from "@/components/features/home/BoardPlaceholder"

describe("BoardPlaceholder", () => {
  describe("正常系", () => {
    it("ボードの場所であることを見出しで伝え、ルミは飾りとして読み上げない", () => {
      render(<BoardPlaceholder />)

      expect(screen.getByRole("heading", { level: 2, name: "ここに学習パスのボードが出ます" })).toBeTruthy()
      expect(screen.queryByRole("img")).toBeNull()
      expect(screen.getByRole("presentation").getAttribute("src")).toBe("/characters/lumi/lumi-idle.svg")
    })
  })
})
