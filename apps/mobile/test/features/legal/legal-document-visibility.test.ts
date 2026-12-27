import { describe, expect, it } from "vitest"

import { shouldListLegalDocument } from "@/features/legal/legal-document-visibility"

describe("shouldListLegalDocument", () => {
  it.each(["ios", "android"] as const)("%s では特定商取引法に基づく表記を一覧に出さない", (platformOs) => {
    expect(shouldListLegalDocument("commerce-disclosure", platformOs)).toBe(false)
  })

  it("web 表示では特定商取引法に基づく表記を一覧に出す", () => {
    expect(shouldListLegalDocument("commerce-disclosure", "web")).toBe(true)
  })

  it.each(["terms", "privacy", "external-transmission"] as const)("%s は iOS・Android でも一覧に出す", (slug) => {
    expect(shouldListLegalDocument(slug, "ios")).toBe(true)
    expect(shouldListLegalDocument(slug, "android")).toBe(true)
  })
})
