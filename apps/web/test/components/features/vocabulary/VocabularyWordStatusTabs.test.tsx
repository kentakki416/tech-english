import { render, screen, within } from "@testing-library/react"

import { VocabularyWordStatusTabs } from "@/components/features/vocabulary/VocabularyWordStatusTabs"

describe("VocabularyWordStatusTabs", () => {
  describe("正常系", () => {
    it("これから・復習中・定着した単語 の順に語数を付けて並べ、それぞれの区分の一覧へのリンクにする", () => {
      render(<VocabularyWordStatusTabs counts={{ learning: 12, mastered: 3, new: 297 }} current="learning" />)

      const links = within(screen.getByRole("navigation", { name: "単語の区分" })).getAllByRole("link")
      expect(links.map(link => [link.textContent, link.getAttribute("href")])).toEqual([
        ["これから 297", "/vocabulary/words?status=new"],
        ["復習中 12", "/vocabulary/words?status=learning"],
        ["定着した単語 3", "/vocabulary/words?status=mastered"],
      ])
    })

    it("探している間は、区分の全体の語数を出さず、どの区分のタブも同じ文字で探したままの一覧へのリンクにする", () => {
      render(<VocabularyWordStatusTabs counts={{ learning: 12, mastered: 3, new: 297 }} current="new" searchQuery="dep" />)

      const links = within(screen.getByRole("navigation", { name: "単語の区分" })).getAllByRole("link")
      expect(links.map(link => [link.textContent, link.getAttribute("href")])).toEqual([
        ["これから", "/vocabulary/words?status=new&q=dep"],
        ["復習中", "/vocabulary/words?status=learning&q=dep"],
        ["定着した単語", "/vocabulary/words?status=mastered&q=dep"],
      ])
    })

    it("どのタブも、区分の名前と語数を途中で折り返さない（狭い幅でも 1 行に収める）", () => {
      render(<VocabularyWordStatusTabs counts={{ learning: 12, mastered: 3, new: 297 }} current="new" />)

      const links = within(screen.getByRole("navigation", { name: "単語の区分" })).getAllByRole("link")
      expect(links.map(link => link.classList.contains("whitespace-nowrap"))).toEqual([true, true, true])
    })

    it("狭い画面で見た目から外す「した単語」も、定着した単語のタブの読み上げの名前には続けて入れる", () => {
      render(<VocabularyWordStatusTabs counts={{ learning: 12, mastered: 3, new: 297 }} current="new" />)

      expect(screen.getByRole("link", { name: "定着した単語 3" }).getAttribute("href")).toBe("/vocabulary/words?status=mastered")
    })

    it("今の区分のタブだけを、今いるページとして読み上げる", () => {
      render(<VocabularyWordStatusTabs counts={{ learning: 12, mastered: 3, new: 297 }} current="mastered" />)

      expect(screen.getByRole("link", { current: "page" }).getAttribute("href")).toBe("/vocabulary/words?status=mastered")
    })
  })
})
