import { render, screen } from "@testing-library/react"

import { GrammarRuns } from "@/components/features/grammar/GrammarRuns"

describe("GrammarRuns", () => {
  describe("正常系", () => {
    it.each([
      ["地の文", false],
      ["太字", true],
    ])("%s：空白を含むコードは、行に入るなら丸ごと次の行へ送り、行より長いときは縁で切れないよう行の幅の中で折り返して、折り返した行にも地と余白を付ける", (_runKind, isBold) => {
      render(
        <p>
          <GrammarRuns runs={[
            { bold: false, code: false, text: "主語のすぐ後ろに動詞が来る（" },
            { bold: isBold, code: true, text: "The CLI now supports ..." },
            { bold: false, code: false, text: "）。" },
          ]}
          />
        </p>,
      )

      const code = screen.getByText("The CLI now supports ...")
      expect(code.closest(".whitespace-nowrap")).toBeNull()
      expect(code.closest(".inline-block")?.classList).toContain("max-w-full")
      expect(code.classList).toContain("box-decoration-clone")
    })

    it("1 語のコードは、行の途中で折り返さない", () => {
      render(<p><GrammarRuns runs={[{ bold: false, code: true, text: "community-maintained" }, { bold: false, code: false, text: " のパッケージ" }]} /></p>)

      expect(screen.getByText("community-maintained").closest(".whitespace-nowrap")).not.toBeNull()
    })

    it("コードは、紙の上の墨色で描く", () => {
      render(<p><GrammarRuns runs={[{ bold: false, code: true, text: "was rejected" }]} /></p>)

      expect(screen.getByText("was rejected").classList).toContain("text-ink")
    })

    it("コードの直前の開き括弧と直後の閉じ括弧・句読点は、コードと同じ箱に入れ、元の run の太さで描く", () => {
      render(
        <p>
          <GrammarRuns runs={[
            { bold: true, code: false, text: "主語（" },
            { bold: false, code: true, text: "The CLI now supports ..." },
            { bold: false, code: false, text: "）。次の文" },
          ]}
          />
        </p>,
      )

      expect(screen.getByText("The CLI now supports ...").closest(".inline-block")?.textContent).toBe("（The CLI now supports ...）。")
      expect(screen.getByText("主語").tagName).toBe("STRONG")
      expect(screen.getByText("（").tagName).toBe("STRONG")
      expect(screen.getByText("）。").closest("strong")).toBeNull()
    })

    it("太字のコードは、隣の括弧を太字にせず、コードだけを太字にする", () => {
      render(
        <p>
          <GrammarRuns runs={[
            { bold: false, code: false, text: "（" },
            { bold: true, code: true, text: "was rejected" },
            { bold: false, code: false, text: "）" },
          ]}
          />
        </p>,
      )

      const box = screen.getByText("was rejected").closest(".inline-block")
      expect(box?.textContent).toBe("（was rejected）")
      expect(box?.querySelector("strong")?.textContent).toBe("was rejected")
      expect(box?.closest("strong")).toBeNull()
    })

    it("語頭のハイフンとその後ろの英字は、太字の run でもコードの中でもハイフンの後で折らない", () => {
      render(
        <p>
          <GrammarRuns runs={[
            { bold: true, code: false, text: "名詞と -ing の関係：" },
            { bold: false, code: true, text: "consider + -ing" },
          ]}
          />
        </p>,
      )

      const [boldWord, codeWord] = screen.getAllByText("-ing")
      expect(boldWord.classList).toContain("whitespace-nowrap")
      expect(boldWord.closest("strong")).not.toBeNull()
      expect(codeWord.classList).toContain("whitespace-nowrap")
      expect(codeWord.closest("code")).not.toBeNull()
    })
  })
})
