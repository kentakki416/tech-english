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

/**
 * element に付いたクラスを 1 つずつに分けて返す（element が無ければ空の配列）
 */
const listClassNames = (element: Element | null): string[] => element?.className.split(/\s+/) ?? []

/**
 * 発音のボタンを付けて表を描き、語句の p・発音のボタン・見出しの箱・見出しと例文を並べる列を返す
 */
const renderFrontHeading = () => {
  render(<PaperCardFront card={CARD} pronunciation={{ onToggle: () => undefined, playing: null }} />)
  const surface = screen.getByText("constraints")
  const heading = surface.parentElement?.parentElement ?? null
  return { column: heading?.parentElement ?? null, heading, soundButton: screen.getByRole("button", { name: "constraint の発音を聞く" }), surface }
}

describe("PaperCardFront", () => {
  describe("正常系", () => {
    it("表の見出しは、語句・発音のボタン・原形・品詞の順に読む", () => {
      render(<PaperCardFront card={CARD} pronunciation={{ onToggle: () => undefined, playing: null }} />)

      const surface = screen.getByText("constraints")
      const soundButton = screen.getByRole("button", { name: "constraint の発音を聞く" })
      const lemma = screen.getByText("constraint")
      const partOfSpeech = screen.getByText("名詞")
      expect([isReadBefore(surface, soundButton), isReadBefore(soundButton, lemma), isReadBefore(lemma, partOfSpeech)]).toEqual([true, true, true])
    })

    it("表の見出しは、640px 未満で語句を包む箱を外し（contents）、語句に 1 行の幅を全部使わせる（basis-full）", () => {
      const { surface } = renderFrontHeading()

      expect({ box: listClassNames(surface.parentElement), surface: listClassNames(surface) }).toEqual({
        box: expect.arrayContaining(["contents"]),
        surface: expect.arrayContaining(["basis-full"]),
      })
    })

    it("表の見出しは、360px 未満で語句の字を 26px にする", () => {
      const { surface } = renderFrontHeading()

      expect(listClassNames(surface)).toEqual(expect.arrayContaining(["max-[360px]:text-[26px]"]))
    })

    it("表は、高さ 500px 以下で 640px 未満のとき、発音のボタンを 28px にし、見出しの中の行の間を 4px、見出しと例文の間を 8px にする", () => {
      const { column, heading, soundButton } = renderFrontHeading()

      expect({ column: listClassNames(column), heading: listClassNames(heading), soundButton: listClassNames(soundButton) }).toEqual({
        column: expect.arrayContaining(["max-sm:short-window:gap-2"]),
        heading: expect.arrayContaining(["max-sm:short-window:gap-y-1"]),
        soundButton: expect.arrayContaining(["max-sm:short-window:size-7"]),
      })
    })
  })
})
