import { render, screen } from "@testing-library/react"

import { PaperCardFront, type VocabularyCard } from "@/components/features/vocabulary/PaperCard"

const CARD: VocabularyCard = {
  citation: "自作",
  lemma: "constraint",
  meaning_ja: "制約",
  meaning_source: "starter",
  note_ja: null,
  part_of_speech: "名詞",
  passage: null,
  pronunciation: { sentence: null, word_url: "https://media.example.com/words/constraint.mp3" },
  sentence: null,
  short_meaning_ja: "制約",
  stage: 1,
  surface: "constraints",
}

/**
 * before が after より前に読まれる（文書の順で先にある）かを返す
 */
const isReadBefore = (before: Element, after: Element): boolean => (before.compareDocumentPosition(after) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0

describe("PaperCardFront", () => {
  describe("正常系", () => {
    it("表の見出しは、640px 未満で発音のボタンを原形・品詞の行に回しても、語句・発音のボタン・原形・品詞の順に読む", () => {
      render(<PaperCardFront card={CARD} pronunciation={{ onToggle: () => undefined, playing: null }} />)

      const surface = screen.getByText("constraints")
      const soundButton = screen.getByRole("button", { name: "constraint の発音を聞く" })
      const lemma = screen.getByText("constraint")
      const partOfSpeech = screen.getByText("名詞")
      expect([isReadBefore(surface, soundButton), isReadBefore(soundButton, lemma), isReadBefore(lemma, partOfSpeech)]).toEqual([true, true, true])
    })
  })
})
