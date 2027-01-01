import { render, screen } from "@testing-library/react"

import { GrammarSectionNav } from "@/components/features/grammar/GrammarSectionNav"

describe("GrammarSectionNav", () => {
  describe("正常系", () => {
    it("前後の節の名前の語頭のハイフンとその後ろの英字は、ハイフンの後で折らない", () => {
      render(
        <GrammarSectionNav
          next={{ href: "/grammar/gerunds/tell-apart", label: "13-3 -ing の見分け方" }}
          previous={{ href: "/grammar/gerunds/after-prepositions", label: "13-2 前置詞 + -ing ── before -ing" }}
        />,
      )

      expect(screen.getAllByText("-ing").map(word => word.classList.contains("whitespace-nowrap"))).toEqual([true, true, true])
      expect(screen.getAllByRole("link").map(link => link.textContent)).toEqual(["← 前へ13-2 前置詞 + -ing ── before -ing", "次へ →13-3 -ing の見分け方"])
    })
  })
})
