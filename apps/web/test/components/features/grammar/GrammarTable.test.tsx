import { render, screen } from "@testing-library/react"

import type { GrammarRun } from "@repo/api-schema"

import { GrammarTable } from "@/components/features/grammar/GrammarTable"

/**
 * 文字を、飾りの無い 1 つの run にする
 */
const buildRuns = (text: string): GrammarRun[] => [{ bold: false, code: false, text }]

/**
 * 要素のクラスを、空白で分けた 1 つずつの配列にして返す
 */
const listClassTokens = (element: HTMLElement): string[] => element.className.split(/\s+/)

describe("GrammarTable", () => {
  describe("正常系", () => {
    it("md 未満では本文のセルの最小幅を 80px・左右の余白を 8px にして列の見出しを文節の切れ目で折り返し、md 以上は最小幅 112px・余白 12px で折り返さない", () => {
      render(
        <GrammarTable
          header={["意味", "例", "訳"].map(buildRuns)}
          rows={[["推量", "It may fail.", "失敗するかもしれない"].map(buildRuns)]}
          sectionHeading="may の意味"
        />,
      )
      const columnHeader = screen.getByRole("columnheader", { name: "意味" })
      const bodyCell = screen.getByRole("cell", { name: "推量" })

      // jsdom はスタイルを計算しないので、幅と折り返しを決めるクラスを見る。文字列のままでは `whitespace-nowrap` が `md:whitespace-nowrap` にも当たるので、1 つずつに分ける
      expect(listClassTokens(columnHeader)).toEqual(expect.arrayContaining(["px-2", "md:px-3", "[text-wrap-style:balance]", "[word-break:auto-phrase]", "md:whitespace-nowrap"]))
      expect(listClassTokens(columnHeader)).not.toContain("whitespace-nowrap")
      expect(listClassTokens(bodyCell)).toEqual(expect.arrayContaining(["min-w-20", "px-2", "md:min-w-28", "md:px-3"]))
      expect(listClassTokens(bodyCell)).not.toContain("min-w-28")
      // 本文まで文節で折ると、文節の分だけ列が広がって 375px の枠に収まらない表が出る
      expect(listClassTokens(bodyCell)).not.toContain("[word-break:auto-phrase]")
    })

    it("行の見出しは、md 未満では本文のセルと同じ最小幅 80px を付けて文節の切れ目で折り返し、md 以上は最小幅を持たず折り返さない", () => {
      render(
        <GrammarTable
          header={["", "数えられる名詞", "数えない名詞"].map(buildRuns)}
          rows={[["どちらにも使える", "a lot of files", "a lot of information"].map(buildRuns)]}
          sectionHeading={undefined}
        />,
      )
      const rowHeader = screen.getByRole("rowheader", { name: "どちらにも使える" })

      expect(listClassTokens(rowHeader)).toEqual(expect.arrayContaining(["min-w-20", "px-2", "md:min-w-0", "md:px-3", "[text-wrap-style:balance]", "[word-break:auto-phrase]", "md:whitespace-nowrap"]))
      expect(listClassTokens(rowHeader)).not.toContain("whitespace-nowrap")
    })
  })
})
