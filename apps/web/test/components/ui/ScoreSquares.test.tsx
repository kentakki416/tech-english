import { render, screen } from "@testing-library/react"

import { ScoreSquares } from "@/components/ui/ScoreSquares"

describe("ScoreSquares", () => {
  describe("正常系", () => {
    it("マスごとに、問題の番号と正誤を読み上げの名前で伝える（色だけに頼らない）", () => {
      render(<ScoreSquares results={[true, false, null]} />)

      expect(screen.getAllByRole("img").map(square => square.getAttribute("aria-label"))).toEqual([
        "Q1 正解",
        "Q2 不正解",
        "Q3 未挑戦",
      ])
    })

    it("問題が無ければマスを出さない", () => {
      render(<ScoreSquares results={[]} />)

      expect(screen.queryAllByRole("img")).toEqual([])
    })
  })
})
