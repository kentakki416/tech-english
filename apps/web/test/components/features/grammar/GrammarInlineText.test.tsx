import { render, screen } from "@testing-library/react"

import { GrammarInlineText } from "@/components/features/grammar/GrammarInlineText"

describe("GrammarInlineText", () => {
  describe("正常系", () => {
    it.each([
      ["暗い地", false],
      ["紙の上", true],
    ])("%s：空白を含むコードは、行に入るなら丸ごと次の行へ送り、行より長いときは縁で切れないよう行の幅の中で折り返して、折り返した行にも地と余白を付ける", (_ground, isOnPaper) => {
      render(<p><GrammarInlineText isOnPaper={isOnPaper} text="説明の `the value returned by the function` を読む" /></p>)

      const code = screen.getByText("the value returned by the function")
      expect(code.closest(".whitespace-nowrap")).toBeNull()
      expect(code.parentElement?.classList).toContain("inline-block")
      expect(code.parentElement?.classList).toContain("max-w-full")
      expect(code.classList).toContain("box-decoration-clone")
    })

    it.each([
      ["暗い地", false],
      ["紙の上", true],
    ])("%s：1 語のコードは、行に入るなら丸ごと次の行へ送り、行より長いときだけ行の幅の中で折る", (_ground, isOnPaper) => {
      render(<p><GrammarInlineText isOnPaper={isOnPaper} text="`config.json` を開く" /></p>)

      // jsdom は幅を計算しないので、箱の幅と折り方を決めるクラスを見る
      expect(screen.getByText("config.json").parentElement?.className.split(" ")).toEqual(expect.arrayContaining(["inline-block", "max-w-full", "break-words"]))
    })

    it("コードの直前の開き括弧と直後の閉じ括弧・句読点・中黒は、コードと同じ箱に入れる", () => {
      render(<p><GrammarInlineText text="説明（`the value returned`）。`in Tokyo`・`at noon` を読む" /></p>)

      expect(screen.getByText("the value returned").closest(".inline-block")?.textContent).toBe("（the value returned）。")
      expect(screen.getByText("in Tokyo").closest(".inline-block")?.textContent).toBe("in Tokyo・")
    })

    it.each([
      ["暗い地", false],
      ["紙の上", true],
    ])("%s：語頭のハイフンとその後ろの英字は、地の文でもコードの中でもハイフンの後で折らず、文字は変えない", (_ground, isOnPaper) => {
      const { container } = render(<p><GrammarInlineText isOnPaper={isOnPaper} text="この -ing は `run the tests with --verbose` の long-running と違う" /></p>)

      expect(screen.getByText("-ing").classList).toContain("whitespace-nowrap")
      expect(screen.getByText("--verbose").classList).toContain("whitespace-nowrap")
      expect(screen.getByText("--verbose").closest("code")).not.toBeNull()
      expect(screen.getByText(/long-running/).closest(".whitespace-nowrap")).toBeNull()
      expect(container.textContent).toBe("この -ing は run the tests with --verbose の long-running と違う")
    })

    it("数字の間のハイフンの語（節の番号）は、ハイフンの後で折らず、文字は変えない", () => {
      const { container } = render(<p><GrammarInlineText text="進行形（3-1）と動名詞（13-1・13-2）" /></p>)

      expect(["3-1", "13-1", "13-2"].map(number => screen.getByText(number).classList.contains("whitespace-nowrap"))).toEqual([true, true, true])
      expect(container.textContent).toBe("進行形（3-1）と動名詞（13-1・13-2）")
    })
  })
})
