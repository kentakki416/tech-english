import type { Element, ElementContent, Root } from "hast"

import { splitByUnresolvedMarks } from "./unresolved-marks"

/**
 * 表のセルの中で改行に使う HTML。Markdown の表のセルには改行を書けないため、下書きはこれで改行している
 */
const LINE_BREAK_HTML_PATTERN = /^<br\s*\/?>$/i

/**
 * text を、【】の印を mark の要素で囲んだ hast の節の並びにする
 */
const markUnresolvedText = (text: string): ElementContent[] =>
  splitByUnresolvedMarks(text).map(part => part.isUnresolvedMark
    ? { children: [{ type: "text", value: part.text }], properties: {}, tagName: "mark", type: "element" }
    : { type: "text", value: part.text })

/**
 * element の子孫の文字の【】の印を mark で囲み、改行の HTML（`<br>`）を br の要素にする。element の子を書き換え、ほかの HTML はそのまま残す
 */
const rewriteLegalTextNodes = (element: Element): void => {
  element.children = element.children.flatMap((child): ElementContent[] => {
    if (child.type === "element") {
      rewriteLegalTextNodes(child)
      return [child]
    }
    if (child.type === "text") return markUnresolvedText(child.value)
    if (child.type === "raw" && LINE_BREAK_HTML_PATTERN.test(child.value.trim())) {
      return [{ children: [], properties: {}, tagName: "br", type: "element" }]
    }
    return [child]
  })
}

/**
 * 法務の文書の Markdown を描く前に、【】の印を目立たせ、表のセルの改行を描けるようにする rehype のプラグイン
 */
export const rehypeLegalText = () => (tree: Root): void => {
  for (const child of tree.children) {
    if (child.type === "element") rewriteLegalTextNodes(child)
  }
}
