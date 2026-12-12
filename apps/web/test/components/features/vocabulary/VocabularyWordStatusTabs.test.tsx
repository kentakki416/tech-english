import { render, screen, within } from "@testing-library/react"

import { VocabularyWordStatusTabs } from "@/components/features/vocabulary/VocabularyWordStatusTabs"

describe("VocabularyWordStatusTabs", () => {
  describe("正常系", () => {
    it("これから・復習中・覚えた単語 の順に語数を付けて並べ、それぞれの区分の一覧へのリンクにする", () => {
      render(<VocabularyWordStatusTabs counts={{ learning: 12, mastered: 3, new: 297 }} current="learning" />)

      const links = within(screen.getByRole("navigation", { name: "単語の区分" })).getAllByRole("link")
      expect(links.map(link => [link.textContent, link.getAttribute("href")])).toEqual([
        ["これから 297", "/vocabulary/words?status=new"],
        ["復習中 12", "/vocabulary/words?status=learning"],
        ["覚えた単語 3", "/vocabulary/words?status=mastered"],
      ])
    })

    it("今の区分のタブだけを、今いるページとして読み上げる", () => {
      render(<VocabularyWordStatusTabs counts={{ learning: 12, mastered: 3, new: 297 }} current="mastered" />)

      expect(screen.getByRole("link", { current: "page" }).getAttribute("href")).toBe("/vocabulary/words?status=mastered")
    })
  })
})
