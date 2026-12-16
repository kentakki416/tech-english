import type { Element } from "hast"

import { buildLegalTableLabel } from "@/features/legal/legal-table"

/**
 * tagName の要素を、children を子にして作る
 */
const buildElement = (tagName: string, children: Element["children"]): Element => ({ children, properties: {}, tagName, type: "element" })

/**
 * 見出しの行の th の子の並び（headerCells）と、本文の 1 行の td の文字（bodyTexts）から、GFM の表の hast を作る
 */
const buildTable = (headerCells: Element["children"][], bodyTexts: string[]): Element => buildElement("table", [
  buildElement("thead", [buildElement("tr", headerCells.map(children => buildElement("th", children)))]),
  buildElement("tbody", [buildElement("tr", bodyTexts.map(text => buildElement("td", [{ type: "text", value: text }])))]),
])

describe("buildLegalTableLabel", () => {
  describe("正常系", () => {
    it("見出しの行の文字を・でつなぎ、本文の行の文字は入れない", () => {
      const table = buildTable([[{ type: "text", value: "送る情報" }], [{ type: "text", value: "送り先" }], [{ type: "text", value: "目的" }]], ["端末の情報", "Google", "広告"])

      expect(buildLegalTableLabel(table)).toBe("表：送る情報・送り先・目的")
    })

    it("見出しの中の要素（【】の印・改行）は文字だけを使う", () => {
      const table = buildTable([
        [{ type: "text", value: "項目" }],
        [buildElement("mark", [{ type: "text", value: "【内容】" }]), buildElement("br", []), { type: "text", value: "補足" }],
      ], ["販売事業者", "【氏名】"])

      expect(buildLegalTableLabel(table)).toBe("表：項目・【内容】補足")
    })
  })

  describe("異常系", () => {
    it("表の節が渡されないとき・見出しがどれも空のときは「表」だけにする", () => {
      expect(buildLegalTableLabel(undefined)).toBe("表")
      expect(buildLegalTableLabel(buildTable([[{ type: "text", value: " " }]], ["内容"]))).toBe("表")
    })
  })
})
