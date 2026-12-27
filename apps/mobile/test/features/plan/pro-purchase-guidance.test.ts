import { describe, expect, it } from "vitest"

import { canShowProPurchaseGuidance } from "@/features/plan/pro-purchase-guidance"

describe("canShowProPurchaseGuidance", () => {
  it.each(["ios", "android"] as const)("%s では Pro の申し込みへの導線を出さない", (platformOs) => {
    expect(canShowProPurchaseGuidance(platformOs)).toBe(false)
  })

  it("web 表示では Pro の申し込みへの導線を出す", () => {
    expect(canShowProPurchaseGuidance("web")).toBe(true)
  })
})
