import { render, screen } from "@testing-library/react"

import type { GrammarChapter } from "@repo/api-schema"

import { GrammarChapterSections } from "@/components/features/grammar/GrammarChapterSections"

const CHAPTER: GrammarChapter = {
  description: "-ing が名詞・名詞の説明・進行形のどれかを見分ける",
  exercise_count: 12,
  goals_ja: [],
  key: "gerunds",
  minutes: 36,
  number: 13,
  required_plan: "free",
  sections: [
    {
      exercise_count: 3,
      key: "gerunds.after-prepositions",
      kind: "read",
      minutes: 9,
      name: "after-prepositions",
      number: 2,
      summary: "前置詞の後ろの動詞は -s を付けず -ing にする",
      title: "前置詞 + -ing",
    },
  ],
  test: { exercise_count: 9, key: "gerunds.test", minutes: 10, title: "章末テスト：動名詞と -ing" },
  title: "動名詞と -ing",
  top_sources: [],
}

describe("GrammarChapterSections", () => {
  describe("正常系", () => {
    it("節の名前と要約の語頭のハイフンとその後ろの英字は、ハイフンの後で折らない", () => {
      render(<GrammarChapterSections chapter={CHAPTER} sectionStates={new Map()} />)

      expect(screen.getAllByText(/^-(ing|s)$/).map(word => [word.textContent, word.classList.contains("whitespace-nowrap")])).toEqual([
        ["-ing", true],
        ["-s", true],
        ["-ing", true],
      ])
    })

    it("2 桁の章の節の番号は、ハイフンの後で折らない", () => {
      render(<GrammarChapterSections chapter={CHAPTER} sectionStates={new Map()} />)

      expect(screen.getByText("13-2").classList).toContain("whitespace-nowrap")
    })
  })
})
