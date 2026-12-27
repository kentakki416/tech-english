import { readLegalMarkdown } from "@/features/legal/legal-document-source"
import { LEGAL_DOCUMENTS } from "@/features/legal/legal-documents"

describe("readLegalMarkdown", () => {
  describe("正常系", () => {
    it.each(LEGAL_DOCUMENTS)("$slug の文面を読め、見出しから始まる", async (document) => {
      const markdown = await readLegalMarkdown(document.slug)

      expect(markdown.startsWith("# ")).toBe(true)
    })

    it.each(LEGAL_DOCUMENTS)("$slug の文面に、下書きのチーム向けの注・専門家に確かめる点・HTML のコメントが残っていない", async (document) => {
      const markdown = await readLegalMarkdown(document.slug)

      expect(markdown.split("\n").filter(line => line.startsWith(">"))).toEqual([])
      expect(markdown).not.toContain("〔確認")
      expect(markdown).not.toContain("<!--")
    })

    it.each(LEGAL_DOCUMENTS)("$slug の文面のリンクは `/` から始めない（アプリから開く版から、ヘッダーのある版やほかの頁へ移さない）", async (document) => {
      const markdown = await readLegalMarkdown(document.slug)
      const linkTargets = [...markdown.matchAll(/\]\(([^)]+)\)/g)].map(([, target]) => target)

      expect(linkTargets.filter(target => target.startsWith("/"))).toEqual([])
    })
  })
})
