import { classifyBillingApiFailure } from "@/features/billing/billing-failure"
import { ApiClientError } from "@/libs/api-client"

/**
 * api の 409 の本文（details[0].code が code）を作る
 */
const buildConflictBody = (code: string) => ({ details: [{ code, message: "A new subscription cannot be started now", path: [] }], error: "Checkout is not available", status_code: 409 })

describe("classifyBillingApiFailure", () => {
  describe("正常系", () => {
    it("503 は決済をつないでいない、404 は記録が無い", () => {
      expect(classifyBillingApiFailure(new ApiClientError(503, { error: "Billing is not configured", status_code: 503 }))).toBe("billing_unavailable")
      expect(classifyBillingApiFailure(new ApiClientError(404, { error: "Stripe customer not found", status_code: 404 }))).toBe("not_found")
    })

    it("409 は details[0].code の理由", () => {
      expect(classifyBillingApiFailure(new ApiClientError(409, buildConflictBody("manual_pro")))).toBe("manual_pro")
      expect(classifyBillingApiFailure(new ApiClientError(409, buildConflictBody("promo_period")))).toBe("promo_period")
      expect(classifyBillingApiFailure(new ApiClientError(409, buildConflictBody("subscription_ongoing")))).toBe("subscription_ongoing")
    })
  })

  describe("異常系", () => {
    it("知らない理由の 409・読めない本文・ほかの status・api に届かない失敗は error", () => {
      expect(classifyBillingApiFailure(new ApiClientError(409, buildConflictBody("billing_unavailable")))).toBe("error")
      expect(classifyBillingApiFailure(new ApiClientError(409, "conflict"))).toBe("error")
      expect(classifyBillingApiFailure(new ApiClientError(500))).toBe("error")
      expect(classifyBillingApiFailure(new TypeError("fetch failed"))).toBe("error")
    })
  })
})
