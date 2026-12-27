import { render, screen } from "@testing-library/react"

import AppLegalLayout, { metadata } from "@/app/legal/app/layout"

describe("AppLegalLayout", () => {
  describe("正常系", () => {
    it("本文だけを出し、ヘッダー・法務のフッターとほかの頁へのリンクを出さない", () => {
      render(<AppLegalLayout><p>利用規約の本文</p></AppLegalLayout>)

      expect(screen.getByText("利用規約の本文")).toBeTruthy()
      expect(screen.queryByRole("banner")).toBeNull()
      expect(screen.queryByRole("navigation", { name: "規約とポリシー" })).toBeNull()
      expect(screen.queryAllByRole("link")).toEqual([])
    })

    it("検索エンジンに載せない", () => {
      expect(metadata.robots).toEqual({ index: false })
    })
  })
})
