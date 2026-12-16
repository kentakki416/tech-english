import type { Element, ElementContent } from "hast"

import { formatScrollRegionLabel } from "@/libs/format"

/**
 * hast の節の子孫の文字をつないで返す。改行（br）などの文字の無い要素は空文字にする
 */
const collectText = (node: ElementContent): string => {
  if (node.type === "text") return node.value
  if (node.type === "element") return node.children.map(collectText).join("")
  return ""
}

/**
 * element の子孫から、tagName の要素を文書の順に集めて返す。見つけた要素の中は探さない
 */
const findDescendantElements = (element: Element, tagName: string): Element[] =>
  element.children.flatMap(child => {
    if (child.type !== "element") return []
    return child.tagName === tagName ? [child] : findDescendantElements(child, tagName)
  })

/**
 * 法務の文書の表を読み上げで見分ける名前を、見出しの行（th）の文字から「表：項目・内容」の形で作る。表の節が渡されないときは「表」にする
 */
export const buildLegalTableLabel = (table: Element | undefined): string =>
  formatScrollRegionLabel("表", table === undefined ? [] : findDescendantElements(table, "th").map(collectText))
