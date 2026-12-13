import { render, screen } from "@testing-library/react"

import { VocabularyWordSearchForm } from "@/components/features/vocabulary/VocabularyWordSearchForm"

/**
 * next/form は App Router の中でしか動かないので、送り先とクエリの名前を見るために素の form にする
 */
vi.mock("next/form", () => ({
  default: ({ children, scroll: _scroll, ...props }: React.ComponentProps<"form"> & { scroll?: boolean }) => <form {...props}>{children}</form>,
}))

/**
 * form を送ったときに付くクエリの name と値を、欄の並び順に返す
 */
const readSubmittedEntries = (): [string, FormDataEntryValue][] => [...new FormData(screen.getByRole<HTMLFormElement>("search")).entries()]

describe("VocabularyWordSearchForm", () => {
  describe("正常系", () => {
    it("単語の一覧の頁へ、今の区分と入れた文字（q）を付けて送る", () => {
      render(<VocabularyWordSearchForm searchQuery="dep" status="new" />)

      expect(screen.getByRole("search").getAttribute("action")).toBe("/vocabulary/words")
      expect(screen.getByRole<HTMLInputElement>("searchbox", { name: "単語を探す" }).value).toBe("dep")
      expect(readSubmittedEntries()).toEqual([["status", "new"], ["q", "dep"]])
    })

    it("探している間は、同じ区分のまま探すのをやめるリンクを出す", () => {
      render(<VocabularyWordSearchForm searchQuery="dep" status="learning" />)

      expect(screen.getByRole("link", { name: "探すのをやめる" }).getAttribute("href")).toBe("/vocabulary/words?status=learning")
    })
  })

  describe("異常系", () => {
    it("探していなければ、欄は空で、探すのをやめるリンクを出さない", () => {
      render(<VocabularyWordSearchForm searchQuery={null} status="new" />)

      expect(screen.getByRole<HTMLInputElement>("searchbox", { name: "単語を探す" }).value).toBe("")
      expect(screen.queryByRole("link", { name: "探すのをやめる" })).toBeNull()
    })
  })
})
