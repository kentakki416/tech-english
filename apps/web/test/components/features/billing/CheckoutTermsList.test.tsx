import { render, screen } from "@testing-library/react"

import { CheckoutTermsList } from "@/components/features/billing/CheckoutTermsList"

const TEXT = "1 か月ごとの自動更新。次の更新日は 2027年3月29日で、今日 1 回目の 980\u00a0円を支払います"

describe("CheckoutTermsList", () => {
  describe("正常系", () => {
    it("数字と単位のまとまりだけを改行しない span で包み、文はそのまま出す", () => {
      const { container } = render(<CheckoutTermsList rows={[{ label: "契約の期間", strongText: "2027年1月8日 14:32 に 7,800\u00a0円", text: TEXT }]} />)

      expect(screen.getByText("契約の期間").nextElementSibling?.textContent).toBe(`2027年1月8日 14:32 に 7,800\u00a0円${TEXT}`)
      expect([...container.querySelectorAll(".whitespace-nowrap")].map(span => span.textContent))
        .toEqual(["2027年1月8日", "7,800\u00a0円", "1 か月", "2027年3月29日", "1 回目", "980\u00a0円"])
    })

    it("数字の無い文と、無い内容（null）はそのまま出す", () => {
      const { container } = render(<CheckoutTermsList rows={[{ label: "使い始め", strongText: null, text: "すぐに Pro を使えます" }]} />)

      expect(screen.getByText("すぐに Pro を使えます")).toBeTruthy()
      expect(container.querySelectorAll(".whitespace-nowrap")).toHaveLength(0)
    })
  })
})
