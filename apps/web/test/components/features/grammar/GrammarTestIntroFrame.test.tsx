import { render, screen } from "@testing-library/react"

import { GrammarTestIntroFrame } from "@/components/features/grammar/GrammarTestIntro"

describe("GrammarTestIntroFrame", () => {
  describe("正常系", () => {
    it("章の名前の語頭のハイフンとその後ろの英字は、ハイフンの後で折らない", () => {
      render(<GrammarTestIntroFrame chapterLabel="第 13 章 動名詞と -ing の見分け" exerciseCount={9} minutes={10}>{null}</GrammarTestIntroFrame>)

      expect(screen.getByText("-ing").classList).toContain("whitespace-nowrap")
      expect(screen.getByText("-ing").closest("p")?.textContent).toBe("第 13 章 動名詞と -ing の見分け")
    })
  })
})
