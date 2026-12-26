import type { Element, Root } from "hast"

import { buildLegalTableLabel, rehypeLegalTableHeading } from "@/features/legal/legal-table"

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

/**
 * tagName の要素を、text だけを子にして作る
 */
const buildTextElement = (tagName: string, text: string): Element => buildElement(tagName, [{ type: "text", value: text }])

describe("rehypeLegalTableHeading", () => {
  describe("正常系", () => {
    it("表に文書の順で直前の h2 の文字を付け、入れ子の中の表にも付ける", () => {
      const operatorTable = buildTable([[{ type: "text", value: "項目" }], [{ type: "text", value: "内容" }]], ["名称", "tech-english"])
      const nestedTable = buildTable([[{ type: "text", value: "項目" }], [{ type: "text", value: "内容" }]], ["期間", "1 年"])
      const tree: Root = {
        children: [
          buildTextElement("h2", "1. 運営者"),
          operatorTable,
          buildElement("h2", [{ type: "text", value: "9. 保存の期間" }, buildTextElement("mark", "【未定】")]),
          buildTextElement("h3", "補足"),
          buildElement("blockquote", [nestedTable]),
        ],
        type: "root",
      }

      rehypeLegalTableHeading()(tree)

      expect(buildLegalTableLabel(operatorTable)).toBe("表：1. 運営者・項目・内容")
      expect(buildLegalTableLabel(nestedTable)).toBe("表：9. 保存の期間【未定】・項目・内容")
    })
  })

  describe("異常系", () => {
    it("最初の h2 より前の表には付けない", () => {
      const table = buildTable([[{ type: "text", value: "項目" }], [{ type: "text", value: "内容" }]], ["販売事業者", "【氏名】"])
      const tree: Root = { children: [buildTextElement("h1", "特定商取引法に基づく表記"), table, buildTextElement("h2", "1. 運営者")], type: "root" }

      rehypeLegalTableHeading()(tree)

      expect(buildLegalTableLabel(table)).toBe("表：項目・内容")
    })
  })
})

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
