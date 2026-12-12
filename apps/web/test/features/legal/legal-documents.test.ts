import { findLegalDocument, LEGAL_DOCUMENTS } from "@/features/legal/legal-documents"

describe("findLegalDocument", () => {
  describe("正常系", () => {
    it("slug の文書を返す", () => {
      expect(findLegalDocument("commerce-disclosure")?.title).toBe("特定商取引法に基づく表記")
    })

    it("文書は利用規約・プライバシーポリシー・特定商取引法に基づく表記・外部送信についての順で、/legal の下にある", () => {
      expect(LEGAL_DOCUMENTS.map(document => [document.title, document.href])).toEqual([
        ["利用規約", "/legal/terms"],
        ["プライバシーポリシー", "/legal/privacy"],
        ["特定商取引法に基づく表記", "/legal/commerce-disclosure"],
        ["外部送信について", "/legal/external-transmission"],
      ])
    })
  })

  describe("異常系", () => {
    it("無い slug なら null を返す", () => {
      expect(findLegalDocument("refund")).toBeNull()
    })
  })
})
