import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import type { SubmittedAttempt } from "@repo/api-schema"

import { WordLookupRow } from "@/components/features/attempt/WordLookupRow"

type WordLookup = SubmittedAttempt["word_lookups"][number]

const DICTIONARY_LOOKUP: WordLookup = {
  lemma: "gallery",
  meaning_ja: "『回廊』,歩廊 / 画廊,美術品陳列場(室) / 《集合的に》見物人",
  short_meaning_ja: "回廊、画廊、見物人",
  source: "dictionary",
  surface: "gallery",
}

const GLOSSARY_LOOKUP: WordLookup = {
  lemma: "stay in sync with",
  meaning_ja: "〜と同期した状態を保つ",
  short_meaning_ja: "〜と同期した状態を保つ",
  source: "glossary",
  surface: "stay in sync with",
}

/**
 * 行を ul の中に描画する
 */
const renderRow = (lookup: WordLookup) => render(<ul><WordLookupRow lookup={lookup} /></ul>)

describe("WordLookupRow", () => {
  describe("正常系", () => {
    it("英和辞書の単語は短い意味を出し、「全部の意味」で辞書の全部の語義に切り替え、「短い意味に戻す」で戻す", async () => {
      const user = userEvent.setup()
      renderRow(DICTIONARY_LOOKUP)
      const toggle = screen.getByRole("button", { name: "全部の意味" })
      const senses = document.getElementById(toggle.getAttribute("aria-controls")!)!
      const shortMeaning = screen.getByText("回廊、画廊、見物人")

      expect(screen.getByText("辞書")).toBeTruthy()
      expect(shortMeaning.hidden).toBe(false)
      expect(senses.hidden).toBe(true)

      await user.click(toggle)

      expect(toggle.getAttribute("aria-expanded")).toBe("true")
      expect(toggle.textContent).toBe("短い意味に戻す")
      expect(shortMeaning.hidden).toBe(true)
      expect(senses.hidden).toBe(false)
      expect(within(senses).getAllByRole("listitem").map(item => item.textContent)).toEqual([
        "『回廊』,歩廊",
        "画廊,美術品陳列場(室)",
        "《集合的に》見物人",
      ])

      await user.click(toggle)

      expect(toggle.getAttribute("aria-expanded")).toBe("false")
      expect(shortMeaning.hidden).toBe(false)
      expect(senses.hidden).toBe(true)
    })

    it("用語集の単語は意味をそのまま出し、「全部の意味」を出さない", () => {
      renderRow(GLOSSARY_LOOKUP)

      expect(screen.getByText("〜と同期した状態を保つ")).toBeTruthy()
      expect(screen.getByText("文脈")).toBeTruthy()
      expect(screen.queryByRole("button")).toBeNull()
    })
  })

  describe("異常系", () => {
    it("意味が無い（用語集が消された・辞書に無い）単語は「―」を出し、「全部の意味」を出さない", () => {
      renderRow({ ...GLOSSARY_LOOKUP, meaning_ja: null, short_meaning_ja: null })

      expect(screen.getByText("―")).toBeTruthy()
      expect(screen.queryByRole("button")).toBeNull()
    })
  })
})
