import { render, screen } from "@testing-library/react"

import { GrammarContinueCard } from "@/components/features/grammar/GrammarContinueCard"
import type { GrammarContinueTarget } from "@/features/grammar/grammar-toc"

const TARGET: GrammarContinueTarget = {
  chapterLabel: "第 13 章 動名詞と -ing の見分け",
  chapterNumber: 13,
  href: "/grammar/gerunds/after-prepositions",
  isStarted: true,
  kind: "read",
  minutes: 9,
  sectionLabel: "13-2 前置詞 + -ing ── before -ing・by -ing・without -ing",
}

describe("GrammarContinueCard", () => {
  describe("正常系", () => {
    it("続きの節の名前の語頭のハイフンとその後ろの英字は、ハイフンの後で折らない", () => {
      render(<GrammarContinueCard target={TARGET} />)

      expect(screen.getAllByText("-ing").map(word => word.classList.contains("whitespace-nowrap"))).toEqual([true, true, true, true])
    })

    it("まだ何も始めていない人に出す章の名前と節の名前も、語頭のハイフンの後で折らない", () => {
      render(<GrammarContinueCard target={{ ...TARGET, isStarted: false, sectionLabel: "13-1 -ing のかたまり" }} />)

      expect(screen.getAllByText("-ing").map(word => [word.closest("p")?.textContent, word.classList.contains("whitespace-nowrap")])).toEqual([
        ["第 13 章 動名詞と -ing の見分け", true],
        [expect.stringContaining("13-1 -ing のかたまり"), true],
      ])
    })
  })
})
