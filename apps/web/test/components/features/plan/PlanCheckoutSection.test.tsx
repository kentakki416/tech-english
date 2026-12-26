import { render, screen } from "@testing-library/react"

import type { GetUserPlanResponse } from "@repo/api-schema"

import { PlanCheckoutSection } from "@/components/features/plan/PlanCheckoutSection"

/**
 * 申し込みを始められ、年額の体験も使える checkout を作り、overrides の項目で上書きする
 */
const buildCheckout = (overrides: Partial<GetUserPlanResponse["checkout"]> = {}): GetUserPlanResponse["checkout"] => ({
  block_reason: null,
  can_start: true,
  is_yearly_trial_available: true,
  promo_ends_at: null,
  ...overrides,
})

describe("PlanCheckoutSection", () => {
  describe("正常系", () => {
    it("申し込みを始められるなら、月額と年額の選択肢を出す", () => {
      render(<PlanCheckoutSection checkout={buildCheckout()} timeZone="Asia/Tokyo" />)

      expect(screen.getByRole("heading", { name: "申し込み" })).toBeTruthy()
      expect(screen.getByRole("link", { name: "月額で申し込む" }).getAttribute("href")).toBe("/settings/plan/checkout?interval=month")
      expect(screen.getByRole("link", { name: "年額で申し込む" }).getAttribute("href")).toBe("/settings/plan/checkout?interval=year")
    })

    it("全員 Pro の期間の中なら、申し込める日時だけを出し、選択肢は出さない", () => {
      render(<PlanCheckoutSection checkout={buildCheckout({ block_reason: "promo_period", can_start: false, promo_ends_at: "2027-01-31T15:00:00.000Z" })} timeZone="Asia/Tokyo" />)

      expect(screen.getByText("公開記念の期間が終わる 2027年2月1日 00:00 から申し込めます。")).toBeTruthy()
      expect(screen.queryByRole("link")).toBeNull()
    })
  })

  describe("異常系", () => {
    it.each(["manual_pro", "subscription_ongoing"] as const)("申し込めない理由が %s なら、区画を出さない", (blockReason) => {
      const { container } = render(<PlanCheckoutSection checkout={buildCheckout({ block_reason: blockReason, can_start: false })} timeZone="Asia/Tokyo" />)

      expect(container.innerHTML).toBe("")
    })
  })
})
