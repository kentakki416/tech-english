import type { Element, Root } from "hast"

import { rehypeLegalText } from "@/features/legal/rehype-legal-text"

/**
 * children を子に持つ td の要素を作る
 */
const buildCell = (children: Element["children"]): Element => ({ children, properties: {}, tagName: "td", type: "element" })

/**
 * cell だけを入れた root に rehypeLegalText をかけ、変わった cell の子を返す
 */
const transformCellChildren = (cell: Element): Element["children"] => {
  const tree: Root = { children: [cell], type: "root" }
  rehypeLegalText()(tree)
  return cell.children
}

describe("rehypeLegalText", () => {
  describe("正常系", () => {
    it("文字の中の【】の印を mark の要素で囲む", () => {
      const children = transformCellChildren(buildCell([{ type: "text", value: "販売事業者：【オーナーが記入：運営者の氏名】" }]))

      expect(children).toEqual([
        { type: "text", value: "販売事業者：" },
        { children: [{ type: "text", value: "【オーナーが記入：運営者の氏名】" }], properties: {}, tagName: "mark", type: "element" },
      ])
    })

    it("子孫の要素の中の文字も囲む", () => {
      const strong: Element = { children: [{ type: "text", value: "【A】" }], properties: {}, tagName: "strong", type: "element" }
      transformCellChildren(buildCell([strong]))

      expect(strong.children).toEqual([{ children: [{ type: "text", value: "【A】" }], properties: {}, tagName: "mark", type: "element" }])
    })

    it("表のセルの改行の HTML（<br>）を br の要素にする", () => {
      const children = transformCellChildren(buildCell([
        { type: "text", value: "月額：申し込みのとき。" },
        { type: "raw", value: "<br>" },
        { type: "text", value: "年額：無料体験の終わり。" },
      ]))

      expect(children).toEqual([
        { type: "text", value: "月額：申し込みのとき。" },
        { children: [], properties: {}, tagName: "br", type: "element" },
        { type: "text", value: "年額：無料体験の終わり。" },
      ])
    })
  })

  describe("異常系", () => {
    it("改行でない HTML は要素にせず、そのまま残す（描くときに react-markdown の skipHtml で捨てる）", () => {
      const children = transformCellChildren(buildCell([{ type: "raw", value: "<script>alert(1)</script>" }]))

      expect(children).toEqual([{ type: "raw", value: "<script>alert(1)</script>" }])
    })
  })
})
