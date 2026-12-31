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
      expect(code.parentElement?.classList).toContain("inline-block")
      expect(code.parentElement?.classList).toContain("max-w-full")
      expect(code.classList).toContain("box-decoration-clone")
    })

    it("1 語のコードは、行の途中で折り返さない", () => {
      render(<p><GrammarRuns runs={[{ bold: false, code: true, text: "community-maintained" }, { bold: false, code: false, text: " のパッケージ" }]} /></p>)

      expect(screen.getByText("community-maintained").closest(".whitespace-nowrap")).not.toBeNull()
    })
  })
})
