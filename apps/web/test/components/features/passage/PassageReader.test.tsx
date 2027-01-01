import { act, render, screen, within } from "@testing-library/react"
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

/**
 * BLOCKS の本文を、「run」を読み上げ中として、本文を送る箱（data-testid が scroller）の中に描画する
 */
const renderReaderWhileReading = () =>
  render(
    <div data-testid="scroller">
      <PassageReader
        blocks={BLOCKS}
        glossary={[]}
        readAloud={{ activeBlockIndex: 0, isAvailable: true, playingBlockIndex: null, reading: { blockIndex: 0, segmentEnd: 3, segmentStart: 2 }, onPlayBlock: vi.fn() }}
        translatedBlocks={new Set()}
        onLookupDictionary={async word => DICTIONARY[word] ?? null}
      />
    </div>,
  )

/**
 * jsdom は配置を計算しないので、element の getBoundingClientRect を、上端が top の高さ 27px の単語の箱に差し替える
 */
const stubWordRect = (element: Element, top: number) =>
  vi.spyOn(element, "getBoundingClientRect").mockReturnValue(DOMRect.fromRect({ height: 27, width: 60, x: 300, y: top }))

/**
 * 1024×768 の画面で、描いた単語のカードの高さを 150px にする（jsdom は高さを計算しない）
 */
const stubDesktopCardHeight = () => {
  vi.stubGlobal("innerWidth", 1024)
  vi.stubGlobal("innerHeight", 768)
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(150)
}

/**
 * 単語のカードの位置（style の top と transform）を返す
 */
const readCardPosition = (card: HTMLElement) => ({ top: card.style.top, transform: card.style.transform })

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

    it("読み上げ中の語があるとき、読み上げ中の語の行の単語を押したら、カードが単語の上に収まるなら上に出す", async () => {
      stubDesktopCardHeight()
      const user = userEvent.setup()
      renderReaderWhileReading()
      const word = screen.getByText("gallery", { selector: "[data-word]" })
      stubWordRect(word, 400)
      stubWordRect(screen.getByText("run", { selector: "[data-word]" }), 400)

      await user.click(word)

      expect(readCardPosition(await screen.findByRole("dialog", { name: "gallery の意味" }))).toEqual({ top: "392px", transform: "translateY(max(-100%, -380px))" })
    })

    it("読み上げ中の語があっても、読み上げ中の行より下の単語を押したら、下に収まるカードは下に出す", async () => {
      stubDesktopCardHeight()
      const user = userEvent.setup()
      renderReaderWhileReading()
      const word = screen.getByText("gallery", { selector: "[data-word]" })
      stubWordRect(word, 400)
      stubWordRect(screen.getByText("run", { selector: "[data-word]" }), 373)

      await user.click(word)

      expect(readCardPosition(await screen.findByRole("dialog", { name: "gallery の意味" }))).toEqual({ top: "435px", transform: "" })
    })

    it("読み上げていないときは、下に収まるカードは下に出す", async () => {
      stubDesktopCardHeight()
      const user = userEvent.setup()
      renderReader()
      const word = screen.getByText("gallery", { selector: "[data-word]" })
      stubWordRect(word, 400)

      await user.click(word)

      expect(readCardPosition(await screen.findByRole("dialog", { name: "gallery の意味" }))).toEqual({ top: "435px", transform: "" })
    })

    it("本文を送っている途中に単語を押したら、本文を送る箱の送りをその場で止める", async () => {
      vi.spyOn(Element.prototype, "scrollHeight", "get").mockImplementation(function (this: Element) {
        return this.getAttribute("data-testid") === "scroller" ? 2000 : 0
      })
      vi.spyOn(Element.prototype, "clientHeight", "get").mockImplementation(function (this: Element) {
        return this.getAttribute("data-testid") === "scroller" ? 600 : 0
      })
      // jsdom は scrollTo を持たない
      Element.prototype.scrollTo = vi.fn()
      const user = userEvent.setup()
      renderReaderWhileReading()
      screen.getByTestId("scroller").scrollTop = 120

      await user.click(screen.getByText("gallery", { selector: "[data-word]" }))

      expect(vi.mocked(Element.prototype.scrollTo).mock.calls).toEqual([[{ behavior: "instant", top: 120 }]])
      expect(vi.mocked(Element.prototype.scrollTo).mock.contexts).toEqual([screen.getByTestId("scroller")])
    })

    it("止めた送りが次のフレームまで進んだら、カードを単語の新しい位置の隣へ置き直す", async () => {
      const frameCallbacks: FrameRequestCallback[] = []
      vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => frameCallbacks.push(callback))
      stubDesktopCardHeight()
      const user = userEvent.setup()
      renderReaderWhileReading()
      const word = screen.getByText("gallery", { selector: "[data-word]" })
      stubWordRect(word, 400)
      await user.click(word)
      const card = await screen.findByRole("dialog", { name: "gallery の意味" })
      stubWordRect(word, 370)

      act(() => frameCallbacks.forEach(callback => callback(0)))

      expect(readCardPosition(card)).toEqual({ top: "405px", transform: "" })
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

    it("空白を含むインラインコードは、直後の句読点ごと行の外へはみ出せる中身の幅の箱に入れ、読み上げ中の印はコードにだけ付ける", () => {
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

      // jsdom は幅を計算しないので、箱の幅を決めるクラスを見る
      const codeBox = screen.getByText("DELETE ... RETURNING").parentElement
      expect(codeBox?.className.split(" ")).toEqual(expect.arrayContaining(["inline-block", "w-max"]))
      expect(codeBox?.textContent).toBe("DELETE ... RETURNING.")
      expect(Array.from(document.querySelectorAll(`[${READING_WORD_ATTRIBUTE}]`), element => element.textContent)).toEqual(["DELETE ... RETURNING"])
    })

    it.each([
      ["空白を含むコード", "DELETE ... RETURNING", "inline-block"],
      ["空白の無いコード", "docker-compose.yaml", "whitespace-nowrap"],
    ])("根拠の範囲の境が%sと直後の句点の間にあっても、句点をコードと同じ箱に入れ、根拠の印はコードまでに付ける", (_kind, code, boxClass) => {
      render(
        <PassageReader
          blocks={[{
            ...BLOCKS[0],
            segments: [
              { can_look_up: true, kind: "word", text: "Use" },
              { kind: "space", text: " " },
              { kind: "code", text: code },
              { kind: "punct", text: "." },
            ],
            text: `Use \`${code}\`.`,
          }]}
          glossary={[]}
          highlight={{ blockIndex: 0, segmentEnd: 3, segmentStart: 0 }}
          translatedBlocks={new Set()}
          onLookupDictionary={async () => null}
        />,
      )

      const codeBox = screen.getByText(code).closest(`.${boxClass}`)
      expect(codeBox?.textContent).toBe(`${code}.`)
      expect(Array.from(document.querySelectorAll("mark"), mark => mark.textContent)).toEqual(["Use ", code])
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

    it("読み上げ中の語の行の単語でも、カードが単語の上に 12px を残して収まらないなら下に出す", async () => {
      stubDesktopCardHeight()
      const user = userEvent.setup()
      renderReaderWhileReading()
      const word = screen.getByText("gallery", { selector: "[data-word]" })
      // 上端 169px の単語の上には、カードの高さ（150px）と単語との間（8px）と画面の上端からの 12px に 1px 足りない
      stubWordRect(word, 169)
      stubWordRect(screen.getByText("run", { selector: "[data-word]" }), 169)

      await user.click(word)

      expect(readCardPosition(await screen.findByRole("dialog", { name: "gallery の意味" }))).toEqual({ top: "204px", transform: "" })
    })

    it("読み上げ中の語の行の単語でも、英和辞書の意味が届いて伸びたカードが単語の上に 12px を残して収まらなくなったら、下に出す", async () => {
      stubDesktopCardHeight()
      // 調べている間のカードは 100px、意味が届いたカードは 160px
      vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(function (this: HTMLElement) {
        return this.textContent?.includes("意味を調べています") ? 100 : 160
      })
      const user = userEvent.setup()
      renderReaderWhileReading()
      const word = screen.getByText("gallery", { selector: "[data-word]" })
      stubWordRect(word, 170)
      stubWordRect(screen.getByText("run", { selector: "[data-word]" }), 170)

      await user.click(word)

      const card = await screen.findByRole("dialog", { name: "gallery の意味" })
      await within(card).findByText("回廊、画廊、見物人")
      expect(readCardPosition(card)).toEqual({ top: "205px", transform: "" })
    })

    it("読み上げ中の語の行の単語で、調べている間のカードが単語の上に入らず下に出たら、英和辞書の意味が届いて低くなっても上へ移さない", async () => {
      stubDesktopCardHeight()
      // 調べている間のカードは 160px、意味が届いたカードは 100px
      vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(function (this: HTMLElement) {
        return this.textContent?.includes("意味を調べています") ? 160 : 100
      })
      const user = userEvent.setup()
      renderReaderWhileReading()
      const word = screen.getByText("gallery", { selector: "[data-word]" })
      stubWordRect(word, 170)
      stubWordRect(screen.getByText("run", { selector: "[data-word]" }), 170)

      await user.click(word)

      const card = await screen.findByRole("dialog", { name: "gallery の意味" })
      await within(card).findByText("回廊、画廊、見物人")
      expect(readCardPosition(card)).toEqual({ top: "205px", transform: "" })
    })

    it("640px 未満は、読み上げ中の語の行の単語でも画面の下のシートに出す", async () => {
      vi.stubGlobal("innerWidth", 375)
      vi.stubGlobal("innerHeight", 667)
      const user = userEvent.setup()
      renderReaderWhileReading()
      const word = screen.getByText("gallery", { selector: "[data-word]" })
      stubWordRect(word, 400)
      stubWordRect(screen.getByText("run", { selector: "[data-word]" }), 400)

      await user.click(word)

      expect(readCardPosition(await screen.findByRole("dialog", { name: "gallery の意味" }))).toEqual({ top: "", transform: "" })
    })

    it("コードが枠に収まるときは区画にせず、Tab で移れない", () => {
      stubScrollAreaWidths({ clientWidth: 600, scrollWidth: 600 })
      renderReader([CODE_BLOCK])

      expect(screen.queryByRole("region")).toBeNull()
      expect(document.querySelector("pre")?.parentElement?.hasAttribute("tabindex")).toBe(false)
    })
  })
})
