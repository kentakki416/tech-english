import { render, screen } from "@testing-library/react"

import { GrammarToc } from "@/components/features/grammar/GrammarToc"

import { buildGrammarCatalog } from "../../../features/grammar/catalog-fixture"

describe("GrammarToc", () => {
  describe("正常系", () => {
    it("ほかの章の名前の語頭のハイフンとその後ろの英字は、ハイフンの後で折らない", () => {
      const catalog = buildGrammarCatalog()
      const [currentChapter, otherChapter] = catalog.parts[0].chapters
      otherChapter.title = "動名詞と -ing の見分け"
      render(<GrammarToc catalog={catalog} chapter={currentChapter} currentKey={currentChapter.sections[0].key} />)

      expect(screen.getByText("-ing").classList).toContain("whitespace-nowrap")
      expect(screen.getByText("-ing").closest("a")?.textContent).toBe("6動名詞と -ing の見分け")
    })

    it("2 桁の章の節の番号は、ハイフンの後で折らない", () => {
      const catalog = buildGrammarCatalog()
      const currentChapter = catalog.parts[0].chapters[0]
      currentChapter.number = 13
      render(<GrammarToc catalog={catalog} chapter={currentChapter} currentKey={currentChapter.sections[0].key} />)

      expect(screen.getByText("13-1").classList).toContain("whitespace-nowrap")
    })
  })
})
