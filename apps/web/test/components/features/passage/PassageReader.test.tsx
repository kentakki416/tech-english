import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import type { AttemptBlock } from "@repo/api-schema"

import { PassageReader } from "@/components/features/passage/PassageReader"
import type { DictionaryLookupResult } from "@/components/features/passage/use-dictionary-lookup"
import { READING_WORD_ATTRIBUTE } from "@/components/features/read-aloud/reading-word-attribute"

import { stubScrollAreaWidths } from "../../../helpers/stub-scroll-area-widths"

const BLOCKS: AttemptBlock[] = [
  {
    lang: null,
    paragraph_number: 1,
    segments: [
      { can_look_up: true, kind: "word", text: "gallery" },
      { kind: "space", text: " " },
      { can_look_up: true, kind: "word", text: "run" },
    ],
    text: "gallery run",
    translation_ja: null,
    type: "paragraph",
  },
]

const CODE_BLOCK: AttemptBlock = {
  lang: "js",
  paragraph_number: null,
  segments: [],
  text: "const [showMore, setShowMore] = useState(false);",
  translation_ja: null,
  type: "code",
}

/**
 * 1 語の見出しのブロックを作る
 */
const buildHeading = (text: string): AttemptBlock => ({
  lang: null,
  paragraph_number: null,
  segments: [{ kind: "word", text }],
  text,
  translation_ja: null,
  type: "heading",
})

const DICTIONARY: Record<string, DictionaryLookupResult> = {
  gallery: {
    headword: "gallery",
    meaningJa: "『回廊』,歩廊 / 画廊,美術品陳列場(室) / 《集合的に》見物人",
    shortMeaningJa: "回廊、画廊、見物人",
  },
  run: {
    headword: "run",
    meaningJa: "走る",
    shortMeaningJa: "走る",
  },
}

/**
 * blocks の本文を描画し、単語を押したときに DICTIONARY から引くようにする
 */
const renderReader = (blocks: AttemptBlock[] = BLOCKS) =>
  render(
    <PassageReader
      blocks={blocks}
      glossary={[]}
      translatedBlocks={new Set()}
      onLookupDictionary={async word => DICTIONARY[word] ?? null}
    />,
  )

describe("PassageReader", () => {
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  describe("正常系", () => {
    it("英和辞書の単語は短い意味を出し、「全部の意味」で辞書の全部の語義に切り替える", async () => {
      const user = userEvent.setup()
      renderReader()

      await user.click(screen.getByText("gallery", { selector: "[data-word]" }))

      const card = await screen.findByRole("dialog", { name: "gallery の意味" })
      const toggle = await within(card).findByRole("button", { name: "全部の意味" })
      const senses = document.getElementById(toggle.getAttribute("aria-controls")!)!
      expect(within(card).getByText("回廊、画廊、見物人").hidden).toBe(false)
      expect(senses.hidden).toBe(true)

      await user.click(toggle)

      expect(toggle.getAttribute("aria-expanded")).toBe("true")
      expect(within(card).getByText("回廊、画廊、見物人").hidden).toBe(true)
      expect(senses.hidden).toBe(false)
      expect(within(senses).getAllByRole("listitem").map(item => item.textContent)).toEqual([
        "『回廊』,歩廊",
        "画廊,美術品陳列場(室)",
        "《集合的に》見物人",
      ])
    })

    it("全部の語義を開いたまま単語を押し直すと、新しいカードは短い意味から出す", async () => {
      const user = userEvent.setup()
      renderReader()
      await user.click(screen.getByText("gallery", { selector: "[data-word]" }))
      await user.click(await within(await screen.findByRole("dialog")).findByRole("button", { name: "全部の意味" }))

      await user.click(screen.getByText("gallery", { selector: "[data-word]" }))

      const card = await screen.findByRole("dialog", { name: "gallery の意味" })
      expect((await within(card).findByRole("button", { name: "全部の意味" })).getAttribute("aria-expanded")).toBe("false")
      expect(within(card).getByText("回廊、画廊、見物人").hidden).toBe(false)
    })

    it("短くしていない（短い意味が全文と同じ）単語は語義をそのまま出し、「全部の意味」を出さない", async () => {
      const user = userEvent.setup()
      renderReader()

      await user.click(screen.getByText("run", { selector: "[data-word]" }))

      const card = await screen.findByRole("dialog", { name: "run の意味" })
      expect((await within(card).findByRole("listitem")).textContent).toBe("走る")
      expect(within(card).queryByRole("button", { name: "全部の意味" })).toBeNull()
    })

    it("コードの枠が中身より狭いときは、言語を名前にした区画にして Tab で移れるようにする", () => {
      stubScrollAreaWidths({ clientWidth: 285, scrollWidth: 420 })
      renderReader([CODE_BLOCK])

      expect(screen.getByRole("region", { name: "コード：js" }).getAttribute("tabindex")).toBe("0")
    })

    it("読み上げ中の範囲の単語とインラインコードにだけ、読み上げ中の語の属性を付ける", () => {
      render(
        <PassageReader
          blocks={[{
            ...BLOCKS[0],
            segments: [
              { can_look_up: true, kind: "word", text: "run" },
              { kind: "space", text: " " },
              { kind: "code", text: "npm" },
              { kind: "space", text: " " },
              { can_look_up: false, kind: "word", text: "install" },
            ],
            text: "run `npm` install",
          }]}
          glossary={[]}
          readAloud={{ activeBlockIndex: 0, isAvailable: true, playingBlockIndex: null, reading: { blockIndex: 0, segmentEnd: 3, segmentStart: 0 }, onPlayBlock: vi.fn() }}
          translatedBlocks={new Set()}
          onLookupDictionary={async () => null}
        />,
      )

      expect(Array.from(document.querySelectorAll(`[${READING_WORD_ATTRIBUTE}]`), element => element.textContent)).toEqual(["run", "npm"])
    })

    it("空白を含むインラインコードは、直後の句読点ごと inline-block の箱に入れ、読み上げ中の印はコードにだけ付ける", () => {
      render(
        <PassageReader
          blocks={[{
            ...BLOCKS[0],
            segments: [
              { can_look_up: true, kind: "word", text: "Use" },
              { kind: "space", text: " " },
              { kind: "code", text: "DELETE ... RETURNING" },
              { kind: "punct", text: "." },
            ],
            text: "Use `DELETE ... RETURNING`.",
          }]}
          glossary={[]}
          readAloud={{ activeBlockIndex: 0, isAvailable: true, playingBlockIndex: null, reading: { blockIndex: 0, segmentEnd: 3, segmentStart: 2 }, onPlayBlock: vi.fn() }}
          translatedBlocks={new Set()}
          onLookupDictionary={async () => null}
        />,
      )

      const codeBox = screen.getByText("DELETE ... RETURNING").parentElement
      expect(codeBox?.className.split(" ")).toEqual(expect.arrayContaining(["inline-block", "max-w-full"]))
      expect(codeBox?.textContent).toBe("DELETE ... RETURNING.")
      expect(Array.from(document.querySelectorAll(`[${READING_WORD_ATTRIBUTE}]`), element => element.textContent)).toEqual(["DELETE ... RETURNING"])
    })

    it("同じ言語のコードが別の見出しの下と同じ見出しの下で並んではみ出しても、区画の名前が違う", () => {
      stubScrollAreaWidths({ clientWidth: 285, scrollWidth: 420 })
      renderReader([
        buildHeading("Install"),
        CODE_BLOCK,
        buildHeading("Usage"),
        CODE_BLOCK,
        CODE_BLOCK,
      ])

      expect(screen.getAllByRole("region").map(region => region.getAttribute("aria-label"))).toEqual([
        "コード：Install・js",
        "コード：Usage・js・1 番目",
        "コード：Usage・js・2 番目",
      ])
    })
  })

  describe("異常系", () => {
    it("単語の上の余白にカードが収まらないときは、カードの上端を画面の上端から 12px の所で止める", async () => {
      vi.stubGlobal("innerWidth", 667)
      vi.stubGlobal("innerHeight", 375)
      const user = userEvent.setup()
      renderReader()
      const word = screen.getByText("gallery", { selector: "[data-word]" })
      vi.spyOn(word, "getBoundingClientRect").mockReturnValue(DOMRect.fromRect({ height: 27, width: 60, x: 300, y: 150 }))

      await user.click(word)

      const card = await screen.findByRole("dialog", { name: "gallery の意味" })
      expect({ left: card.style.left, top: card.style.top, transform: card.style.transform }).toEqual({ left: "300px", top: "142px", transform: "translateY(max(-100%, -130px))" })
    })

    it("コードが枠に収まるときは区画にせず、Tab で移れない", () => {
      stubScrollAreaWidths({ clientWidth: 600, scrollWidth: 600 })
      renderReader([CODE_BLOCK])

      expect(screen.queryByRole("region")).toBeNull()
      expect(document.querySelector("pre")?.parentElement?.hasAttribute("tabindex")).toBe(false)
    })
  })
})
