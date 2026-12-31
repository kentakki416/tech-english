import type { Element, ElementContent, Root } from "hast"

import { formatScrollRegionLabel } from "@/libs/format"

const SECTION_HEADING_PROPERTY = "dataSectionHeading"

/**
 * hast の節の子孫の文字をつないで返す。改行（br）などの文字の無い要素は空文字にする
 */
const collectText = (node: ElementContent): string => {
  if (node.type === "text") return node.value
  if (node.type === "element") return node.children.map(collectText).join("")
  return ""
}

/**
 * parent の子孫から、tagNames のどれかの要素を文書の順に集めて返す。見つけた要素の中は探さない
 */
const findDescendantElements = (parent: Element | Root, tagNames: string[]): Element[] =>
  parent.children.flatMap(child => {
    if (child.type !== "element") return []
    return tagNames.includes(child.tagName) ? [child] : findDescendantElements(child, tagNames)
  })

/**
 * 法務の文書の表に、文書の順で直前にある見出し（h2）の文字を属性で付ける rehype のプラグイン。最初の h2 より前の表には付けない
 */
export const rehypeLegalTableHeading = () => (tree: Root): void => {
  let sectionHeading: string | undefined
  for (const element of findDescendantElements(tree, ["h2", "table"])) {
    if (element.tagName === "h2") sectionHeading = collectText(element)
    else if (sectionHeading !== undefined) element.properties[SECTION_HEADING_PROPERTY] = sectionHeading
  }
}

/**
 * 法務の文書の表を読み上げで見分ける名前を、直前の見出し（rehypeLegalTableHeading が付けた属性）と見出しの行（th）の文字から
 * 「表：1. 運営者・項目・内容」の形で作る。表の節が渡されないときと、見出しの文字がどれも空のときは「表」にする
 */
export const buildLegalTableLabel = (table: Element | undefined): string => {
  if (table === undefined) return formatScrollRegionLabel("表", [])
  const sectionHeading = table.properties[SECTION_HEADING_PROPERTY]
  return formatScrollRegionLabel("表", [
    typeof sectionHeading === "string" ? sectionHeading : "",
    ...findDescendantElements(table, ["th"]).map(collectText),
  ])
}
