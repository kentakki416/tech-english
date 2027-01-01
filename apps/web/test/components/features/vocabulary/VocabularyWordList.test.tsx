import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import type { VocabularyWordResponse } from "@repo/api-schema"

import { VocabularyWordList } from "@/components/features/vocabulary/VocabularyWordList"

const STARTER_WORD: VocabularyWordResponse = {
  citation: "自作",
  due_date: "2026-12-22",
  lemma: "by default",
  meaning_ja: "既定では（何も指定しなければ）",
  meaning_source: "starter",
  note_ja: null,
  part_of_speech: "熟語",
  passage: null,
  sentence: { highlight_end: 10, highlight_start: 0, text: "By default, logs are written to standard output." },
  short_meaning_ja: "既定では（何も指定しなければ）",
  stage: 3,
  surface: "By default",
}

const DICTIONARY_WORD: VocabularyWordResponse = {
  citation: null,
  due_date: null,
  lemma: "gallery",
  meaning_ja: "『回廊』,歩廊 / 画廊,美術品陳列場(室) / 《集合的に》見物人 / (鉱山の)坑道",
  meaning_source: "dictionary",
  note_ja: null,
  part_of_speech: null,
  passage: { id: 7, title: "Rendering lists" },
  sentence: { highlight_end: 11, highlight_start: 4, text: "The gallery shows images." },
  short_meaning_ja: "回廊、画廊、見物人",
  stage: null,
  surface: "gallery",
}

describe("VocabularyWordList", () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  describe("正常系", () => {
    it("行に見出し語・品詞・短い意味・段階を出す", () => {
      render(<VocabularyWordList initialPage={{ next_cursor: null, words: [STARTER_WORD, DICTIONARY_WORD] }} status="learning" />)

      const [starterRow, dictionaryRow] = screen.getAllByRole("button", { expanded: false })
      expect(starterRow.textContent).toBe("by default熟語既定では（何も指定しなければ）段階 3/4")
      expect(dictionaryRow.textContent).toBe("gallery回廊、画廊、見物人これから")
    })

    it("見出し語は 1 語が行より長いときだけ切り、品詞は収まらなければ次の行へ回す。360px 未満は段階の文字を見た目から外し、読み上げには残す", () => {
      render(<VocabularyWordList initialPage={{ next_cursor: null, words: [STARTER_WORD] }} status="learning" />)

      const lemma = screen.getByText("by default")
      expect(lemma.className).toContain("break-words")
      expect(lemma.className).not.toContain("[overflow-wrap:anywhere]")
      expect(lemma.parentElement?.className).toContain("flex-wrap")
      expect(screen.getByText("段階 3/4").className).toContain("max-[360px]:sr-only")
    })

    it("単語を押すと意味と出会った 1 文を開き、もう一度押すと閉じる。自作の例文は「オリジナルの例文」と出す", async () => {
      const user = userEvent.setup()
      render(<VocabularyWordList initialPage={{ next_cursor: null, words: [STARTER_WORD] }} status="learning" />)
      const row = screen.getByRole("button", { name: /by default/ })
      const detail = document.getElementById(row.getAttribute("aria-controls")!)!

      expect(detail.hidden).toBe(true)

      await user.click(row)

      expect(row.getAttribute("aria-expanded")).toBe("true")
      expect(detail.hidden).toBe(false)
      expect(within(detail).getByText("By default").tagName).toBe("MARK")
      expect(within(detail).getByText("— オリジナルの例文")).toBeTruthy()
      expect(within(detail).getByText("次の復習は 12月22日（火）")).toBeTruthy()

      await user.click(row)

      expect(row.getAttribute("aria-expanded")).toBe("false")
      expect(detail.hidden).toBe(true)
    })

    it("問題で出会った単語は、開くと問題の題名と辞書の短い意味を出し、「全部の意味」で辞書の全部の語義に切り替える", async () => {
      const user = userEvent.setup()
      render(<VocabularyWordList initialPage={{ next_cursor: null, words: [DICTIONARY_WORD] }} status="new" />)
      const row = screen.getByRole("button", { name: /gallery/ })

      await user.click(row)

      const detail = document.getElementById(row.getAttribute("aria-controls")!)!
      const toggle = within(detail).getByRole("button", { name: "全部の意味" })
      const senses = document.getElementById(toggle.getAttribute("aria-controls")!)!
      expect(within(detail).getByText("— Rendering lists より")).toBeTruthy()
      expect(within(detail).getByText("回廊、画廊、見物人")).toBeTruthy()
      expect(within(detail).getByText("英和辞書（一般的な意味）")).toBeTruthy()
      expect(senses.hidden).toBe(true)

      await user.click(toggle)

      expect(toggle.getAttribute("aria-expanded")).toBe("true")
      expect(toggle.textContent).toBe("短い意味に戻す")
      expect(senses.hidden).toBe(false)
      expect(within(senses).getAllByRole("listitem").map(item => item.textContent)).toEqual([
        "『回廊』,歩廊",
        "画廊,美術品陳列場(室)",
        "《集合的に》見物人",
        "(鉱山の)坑道",
      ])
      expect(within(detail).getByText("回廊、画廊、見物人").closest("[hidden]")).not.toBeNull()
    })

    it("問題の題名のバッククォートで囲んだ英語は、紙の上のコードの見た目にし、バッククォートを出さない", async () => {
      const user = userEvent.setup()
      const word = { ...DICTIONARY_WORD, passage: { id: 3944, title: "Constraint Checking in `UPDATE` Statements" } }
      render(<VocabularyWordList initialPage={{ next_cursor: null, words: [word] }} status="new" />)
      const row = screen.getByRole("button", { name: /gallery/ })

      await user.click(row)

      const detail = document.getElementById(row.getAttribute("aria-controls")!)!
      expect(within(detail).getByText("UPDATE").tagName).toBe("CODE")
      expect(detail.textContent).toContain("— Constraint Checking in UPDATE Statements より")
      expect(detail.textContent).not.toContain("`")
    })

    it("用語集と最初の束の意味は短くしていないので、「全部の意味」を出さない", async () => {
      const user = userEvent.setup()
      render(<VocabularyWordList initialPage={{ next_cursor: null, words: [STARTER_WORD] }} status="learning" />)
      const row = screen.getByRole("button", { name: /by default/ })

      await user.click(row)

      const detail = document.getElementById(row.getAttribute("aria-controls")!)!
      expect(within(detail).queryByRole("button", { name: "全部の意味" })).toBeNull()
    })

    it("「さらに表示」で、同じ区分の続きを見出し語の cursor を符号化して取り、後ろに足す", async () => {
      const user = userEvent.setup()
      const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ next_cursor: null, words: [DICTIONARY_WORD] })))
      vi.stubGlobal("fetch", fetchMock)
      render(<VocabularyWordList initialPage={{ next_cursor: "by default", words: [STARTER_WORD] }} status="learning" />)

      await user.click(screen.getByRole("button", { name: "さらに表示" }))

      expect(await screen.findByRole("button", { name: /gallery/ })).toBeTruthy()
      expect(fetchMock).toHaveBeenCalledWith("/api/vocabulary/words?status=learning&cursor=by+default")
      expect(screen.queryByRole("button", { name: "さらに表示" })).toBeNull()
    })

    it("探している間の「さらに表示」は、同じ文字で探した続きを取る", async () => {
      const user = userEvent.setup()
      const bypassWord = { ...DICTIONARY_WORD, lemma: "bypass", surface: "bypass" }
      const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ next_cursor: null, words: [bypassWord] })))
      vi.stubGlobal("fetch", fetchMock)
      render(<VocabularyWordList initialPage={{ next_cursor: "by default", words: [STARTER_WORD] }} searchQuery="by" status="learning" />)

      await user.click(screen.getByRole("button", { name: "さらに表示" }))

      expect(await screen.findByRole("button", { name: /bypass/ })).toBeTruthy()
      expect(fetchMock).toHaveBeenCalledWith("/api/vocabulary/words?status=learning&q=by&cursor=by+default")
    })
  })

  describe("異常系", () => {
    it("続きを読み込めなければ、失敗の文を出し、今の行は残す", async () => {
      const user = userEvent.setup()
      vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 500 })))
      render(<VocabularyWordList initialPage={{ next_cursor: "by default", words: [STARTER_WORD] }} status="learning" />)

      await user.click(screen.getByRole("button", { name: "さらに表示" }))

      expect((await screen.findByRole("alert")).textContent).toBe("読み込めませんでした。時間をおいて再度お試しください。")
      expect(screen.getByRole("button", { name: /by default/ })).toBeTruthy()
    })

    it("区分に単語が無ければ、区分ごとの案内と次の行動のリンクを出す", () => {
      render(<VocabularyWordList initialPage={{ next_cursor: null, words: [] }} status="mastered" />)

      expect(screen.getByText("定着した単語はまだありません")).toBeTruthy()
      expect(screen.getByRole("link", { name: "単語帳へ" }).getAttribute("href")).toBe("/vocabulary")
    })

    it("探して見つからなければ、探し方の案内と、探すのをやめるリンクを出す", () => {
      render(<VocabularyWordList initialPage={{ next_cursor: null, words: [] }} searchQuery="xyz" status="new" />)

      expect(screen.getByText("「xyz」で始まる単語はありません")).toBeTruthy()
      expect(screen.getByRole("link", { name: "探すのをやめる" }).getAttribute("href")).toBe("/vocabulary/words?status=new")
    })
  })
})
