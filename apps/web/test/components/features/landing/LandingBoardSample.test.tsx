import { render, screen } from "@testing-library/react"

import { LandingBoardSample } from "@/components/features/landing/LandingBoardSample"

describe("LandingBoardSample", () => {
  describe("正常系", () => {
    it("ボードの見本を、説明を名前にした図として出す", () => {
      render(<LandingBoardSample />)

      expect(screen.getByRole("figure", { name: /ホームのボードの見本/ })).toBeTruthy()
    })

    it("見本のマスとカードは押せない（リンクもボタンも置かない）", () => {
      render(<LandingBoardSample />)

      expect(screen.queryAllByRole("link", { hidden: true })).toHaveLength(0)
      expect(screen.queryAllByRole("button", { hidden: true })).toHaveLength(0)
    })
  })
})
