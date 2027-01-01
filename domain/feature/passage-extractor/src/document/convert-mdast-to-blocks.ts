import type { Blockquote, Code, Heading, List, ListItem, Paragraph, PhrasingContent, Root, RootContent } from "mdast"

import type { PassageBlock } from "@repo/domain"

import { LIST_ITEM_LABEL_MAX_WORDS, PROSE_COMPONENT_NAMES } from "./const"
import type { MdxJsxFlowElement } from "./markdown-jsx"
import { INLINE_CODE_PATTERN } from "./passage-rules"
import { removeLeftoverBlocks } from "./remove-leftover-blocks"

/**
 * 見出しの深さと、箇条書きの項目の見出しから作った見出しかを持つブロック。切り分けと跡の判定にだけ使い、保存する前に PassageBlock に戻す
 */
export type DocumentBlock = PassageBlock & { headingDepth?: number; isListItemLabel?: true }

/**
 * 本文に残さなかった内容（図・表・コードの実行例など）があった位置の印。跡の段落を落とす判定にだけ使い、ブロックの列からは除く
 */
export type OmittedContentMark = { type: "omitted" }

/**
 * mdast から変換した直後の列の要素。本文のブロックか、本文に残さなかった内容の印
 */
export type ConvertedBlock = DocumentBlock | OmittedContentMark

const OMITTED_CONTENT_MARK: OmittedContentMark = { type: "omitted" }

/**
 * Hugo のショートコード（`{{< note >}}` / `{{% tab %}}`）。Kubernetes のドキュメントの Markdown に残る
 */
const HUGO_SHORTCODE_PATTERN = /\{\{[<%].*?[%>]\}\}/g

/**
 * Kubernetes の用語のツールチップ（`{{< glossary_tooltip text="nodes" term_id="node" >}}`）。文の一部なので消さずに語に置き換える
 */
const GLOSSARY_TOOLTIP_PATTERN = /\{\{[<%]\s*glossary_tooltip\b(.*?)[%>]\}\}/g

/**
 * ショートコードの引数の並び（args）から、name の引数（`name="value"`）の値を返す。無ければ null
 */
const findShortcodeArgument = (args: string, name: string): string | null =>
  new RegExp(`\\b${name}="([^"]*)"`).exec(args)?.[1] ?? null

/**
 * テキストの glossary_tooltip のショートコードを、表示される語（text）に置き換える。text が無ければ term_id（用語集の見出しの代わり）、どちらも無ければ空にする
 */
const replaceGlossaryTooltips = (text: string): string =>
  text.replace(GLOSSARY_TOOLTIP_PATTERN, (_match, args: string) =>
    findShortcodeArgument(args, "text") ?? findShortcodeArgument(args, "term_id") ?? "")

/**
 * ショートコードの閉じの印（`/`）と名前
 */
const HUGO_SHORTCODE_NAME_PATTERN = /^\{\{[<%]\s*(\/?)\s*([\w-]+)/

/**
 * 値を埋めずに、行の頭や段落の前後に置く Hugo のショートコード（囲み・注記・図・取り込みなど）の名前
 */
const HUGO_BLOCK_SHORTCODE_NAMES: ReadonlySet<string> = new Set([
  "accordion",
  "alert",
  "caution",
  "code_sample",
  "codenew",
  "details",
  "feature-state",
  "figure",
  "glossary_definition",
  "heading",
  "include",
  "mermaid",
  "note",
  "tab",
  "tabs",
  "thirdparty-content",
  "warning",
])

const WORD_CHARACTER_PATTERN = /[A-Za-z0-9]/

/**
 * テキストの文の中に、値を埋める Hugo のショートコード（`v{{< skew latestVersion >}}`・`{{< param "version" >}}`）があるかを判定する。
 * glossary_tooltip（語に置き換える）・囲みや注記のショートコード・同じテキストに閉じのあるショートコードは数えない。
 * 前に語があり、後ろにも何か続くか、語に直接くっついているものを文の中とみなす
 */
const hasInlineValueShortcode = (rawText: string): boolean => {
  const text = replaceGlossaryTooltips(rawText.replace(/\s+/g, " ")).replace(INLINE_CODE_PATTERN, " ")
  return [...text.matchAll(HUGO_SHORTCODE_PATTERN)].some((match) => {
    const [, closingSlash, name] = HUGO_SHORTCODE_NAME_PATTERN.exec(match[0]) ?? []
    if (closingSlash || name === undefined || HUGO_BLOCK_SHORTCODE_NAMES.has(name)) return false
    if (new RegExp(`\\{\\{[<%]\\s*/\\s*${name}\\b`).test(text)) return false
    const before = text.slice(0, match.index).replace(HUGO_SHORTCODE_PATTERN, "")
    const after = text.slice(match.index + match[0].length).replace(HUGO_SHORTCODE_PATTERN, "")
    const isAttached = WORD_CHARACTER_PATTERN.test(before.slice(-1)) || WORD_CHARACTER_PATTERN.test(after.charAt(0))
    return isAttached || (WORD_CHARACTER_PATTERN.test(before) && after.trim() !== "")
  })
}

/**
 * Liquid のタグ（`{% for m in page.maintainers %}`）。Hugo のショートコード（`{{% tab %}}`）は含めない
 */
const LIQUID_TAG_PATTERN = /(?<!\{)\{%[^%]*%\}(?!\})/

/**
 * テキストのインラインコードの外に、Liquid のタグがあるかを判定する
 */
const hasLiquidTag = (rawText: string): boolean => LIQUID_TAG_PATTERN.test(rawText.replace(INLINE_CODE_PATTERN, " "))

/**
 * GitHub の注記（`> [!NOTE]` / `> [!WARNING]` など）の先頭のマーカー
 */
const GITHUB_ALERT_MARKER_PATTERN = /^\[![A-Za-z]+\]\s*/

/**
 * 引用の頭の注意書きの語（DuckDB の `> Tip To …`・`> Bestpractice Avoid …`、Travis CI の `> BETA Custom builds …`）。
 * 後ろの語が大文字・インラインコード・引用符・括弧で始まるものだけにし、文の一部の語（「Note that …」「Note the …」）は含めない
 */
const CALLOUT_LABEL_PATTERN = /^(BETA|Bestpractice|Deprecated|Important|Note|Tip|Warning)\s+(?=[A-Z`"“(])/

/**
 * 引用のテキストの頭の注意書きの語の後ろに「:」を足したテキストを返す（「Tip To visualize …」→「Tip: To visualize …」）。Bestpractice は「Best practice」にする
 */
const addCalloutLabelColon = (text: string): string =>
  // DuckDB のサイトは Bestpractice を「Best practice」と出すので、それに合わせる
  text.replace(CALLOUT_LABEL_PATTERN, (_match, label: string) => `${label === "Bestpractice" ? "Best practice" : label}: `)

/**
 * コード以外のテキストを本文の形に整える。glossary_tooltip は語に置き換え、それ以外のショートコードは消し、空白の連続を 1 つにして前後の空白を除く
 */
const normalizeProseText = (text: string): string =>
  // ショートコードが改行をまたぐこともあるので、空白をまとめてからショートコードを処理する
  replaceGlossaryTooltips(text.replace(/\s+/g, " ")).replace(HUGO_SHORTCODE_PATTERN, "").replace(/\s+/g, " ").trim()

/**
 * Kramdown の属性の並び（`{: data-file=".travis.yml"}`・`{:.app}`・`` `x`{:.language-sql .highlight} ``）。
 * 属性は英字で始まる `.class`・`#id` と `key="value"` だけに限り、Elixir のタプル（`{:ok, value}`）や数字で始まる書式の指定（`{:02d}`・`{:.2f}`）は含めない
 */
const KRAMDOWN_ATTRIBUTE_LIST_PATTERN = /\{:\s*(?:(?:[.#][A-Za-z][\w-]*|[\w-]+=(?:"[^"]*"|'[^']*'))\s*)+\}/g

/**
 * インラインのノードをテキストにする。インラインコードはバッククォートつきで残し、リンクはテキストだけ残す。テキストの中の Kramdown の属性の並びは消す
 */
const convertInlineToText = (node: PhrasingContent): string => {
  switch (node.type) {
  case "text":
    return node.value.replace(KRAMDOWN_ATTRIBUTE_LIST_PATTERN, "")
  case "inlineCode":
    return `\`${node.value}\``
  case "break":
    return " "
  case "footnoteReference":
  case "html":
  case "image":
  case "imageReference":
    return ""
  default:
    // emphasis / strong / delete / link / linkReference / mdxJsxTextElement は子を再帰する（link の URL は捨てる）。
    // mdxTextExpression のように子を持たないものは空にする
    return "children" in node ? node.children.map(convertInlineToText).join("") : ""
  }
}

/**
 * 段落・見出しの中のインラインのノードを、整えた本文のテキストにする
 */
export const convertPhrasingToText = (nodes: PhrasingContent[]): string =>
  normalizeProseText(nodes.map(convertInlineToText).join(""))

/**
 * インラインのノードを、リンクの中身（リンクの文字と URL）を除いてテキストにする
 */
const convertInlineToTextWithoutLinks = (node: PhrasingContent): string => {
  if (node.type === "link" || node.type === "linkReference") return ""
  return "children" in node ? node.children.map(convertInlineToTextWithoutLinks).join("") : convertInlineToText(node)
}

/**
 * インラインのノードがリンクか、リンクを含むかを判定する
 */
const hasLink = (node: PhrasingContent): boolean =>
  node.type === "link" || node.type === "linkReference" || ("children" in node && node.children.some(hasLink))

/**
 * リンクを除いた後に残る、3 語以下のラベルと「:」と区切りの記号だけのテキスト（「See also:」「Documentation:」）
 */
const LINK_LABEL_PATTERN = /^(?:[A-Za-z][\w'-]*\s*){1,3}:[\s,;.|·•–—-]*$/

/**
 * 文の終わりの記号（. ! ?）。後ろの閉じの引用符・括弧は含める
 */
const SENTENCE_END_MARK_PATTERN = /[.!?]["'”’)\]]*$/

/**
 * インラインのノードが、インラインコードか、強調などで包んだインラインコードだけかを判定する
 */
const isInlineCodeOnly = (node: PhrasingContent): boolean =>
  node.type === "inlineCode" || ("children" in node && node.children.length > 0 && node.children.every(isInlineCodeOnly))

/**
 * インラインのノードが、文字がインラインコードだけのリンク（`[`extends`](…)`）か、それを含む（強調で包んだものなど）かを判定する
 */
const hasCodeLink = (node: PhrasingContent): boolean =>
  ((node.type === "link" || node.type === "linkReference") && isInlineCodeOnly(node)) ||
  ("children" in node && node.children.some(hasCodeLink))

/**
 * 段落がリンクだけか（リンクの文字と URL を除くと語が残らないか、ラベルと「:」だけが残る）を判定する。
 * ラベルの無いリンクだけの段落でも、文字がインラインコードのリンクを持つものと、文の終わりの記号で終わるものはリンクだけとみなさない
 */
const isLinkOnly = (nodes: PhrasingContent[]): boolean => {
  if (!nodes.some(hasLink)) return false
  const textWithoutLinks = normalizeProseText(nodes.map(convertInlineToTextWithoutLinks).join(""))
  if (LINK_LABEL_PATTERN.test(textWithoutLinks)) return true
  if (WORD_CHARACTER_PATTERN.test(textWithoutLinks)) return false
  // 文字がインラインコードのリンク（設定・API の名前）は、移動のためのリンクでなく、名前の一覧の中身なので残す
  if (nodes.some(hasCodeLink)) return false
  // 文をまるごとリンクにした項目（「[Consider using external Secret store providers](…).」）は、移動のためのリンクの一覧でなく本文の一部なので残す
  return !SENTENCE_END_MARK_PATTERN.test(normalizeProseText(nodes.map(convertInlineToText).join("")))
}

/**
 * 見出しのノードを、見出しの深さを持つ heading のブロックにする。テキストが空なら捨てる
 */
const convertHeading = (node: Heading): DocumentBlock[] => {
  const text = convertPhrasingToText(node.children)
  return text ? [{ headingDepth: node.depth, text, type: "heading" }] : []
}

const HTML_COMMENT_PATTERN = /<!--[\s\S]*?-->/g

const HTML_TAG_PATTERN = /<[^>]*>/g

const HTML_MEDIA_TAG_PATTERN = /<(?:iframe|img|picture|svg|table|video)\b/i

/**
 * HTML がテキストかメディアの要素を持つかを判定する。コメントは除いて見る
 */
const hasHtmlContent = (html: string): boolean => {
  const withoutComments = html.replace(HTML_COMMENT_PATTERN, "")
  // 囲みのタグだけの HTML（`<div class="tabs">`）は、間の Markdown が兄弟のノードに残るので内容に数えない
  return HTML_MEDIA_TAG_PATTERN.test(withoutComments) || withoutComments.replace(HTML_TAG_PATTERN, "").trim() !== ""
}

/**
 * インラインのノードが、画像か、画像をリンクで包んだもの（`[![diagram](d.png)](d.png)`・サイトの `<a><img></a>`）かを判定する
 */
const isImageContent = (node: PhrasingContent): boolean => {
  switch (node.type) {
  case "image":
  case "imageReference":
    return true
  case "link":
  case "linkReference":
    return node.children.some(isImageContent)
  default:
    return false
  }
}

/**
 * 段落が画像を持つかを判定する
 */
const hasImageContent = (node: Paragraph): boolean => node.children.some(isImageContent)

/**
 * 定義の一覧（kramdown の `term` の次の行の `: definition`）の、定義の行の頭。CommonMark では段落の中の改行として残る
 */
const DEFINITION_LINE_PATTERN = /\s*\n:[ \t]+/

/**
 * 段落が画像の無いリンクだけの段落かを判定する
 */
const isLinkOnlyParagraph = (node: Paragraph): boolean => !hasImageContent(node) && isLinkOnly(node.children)

/**
 * 段落を本文に残さないか（リンクだけの段落を落とすときのリンクだけの段落か、値を埋める Hugo のショートコードか Liquid のタグを文の中に持つ段落か）を判定する
 */
const isDiscardedParagraph = (node: Paragraph, shouldDropLinkOnly: boolean): boolean => {
  if (shouldDropLinkOnly && isLinkOnlyParagraph(node)) return true
  const rawText = node.children.map(convertInlineToText).join("")
  // ショートコードの値や Liquid のタグが作る文は分からず、消すと「such as v, the latest minor release」のような文が残るため、段落ごと落とす
  return hasInlineValueShortcode(rawText) || hasLiquidTag(rawText)
}

/**
 * 段落のノードを paragraph のブロックにする。テキストが空なら捨てる。定義の一覧の段落は「term: definition」の list_item にする。
 * 画像を持つ段落は、テキストのブロックの後ろに本文に残さなかった内容の印を置く。本文に残さない段落（isDiscardedParagraph）は捨てる
 */
const convertParagraph = (node: Paragraph): ConvertedBlock[] => {
  if (isDiscardedParagraph(node, true)) return []
  const rawText = node.children.map(convertInlineToText).join("")
  const isDefinition = DEFINITION_LINE_PATTERN.test(rawText)
  const text = normalizeProseText(rawText.split(DEFINITION_LINE_PATTERN).join(": "))
  const blocks: ConvertedBlock[] = text ? [{ text, type: isDefinition ? "list_item" : "paragraph" }] : []
  return hasImageContent(node) ? [...blocks, OMITTED_CONTENT_MARK] : blocks
}

/**
 * コードブロックのノードを、末尾の改行を除いた code のブロック（言語があれば lang つき）にする。空白だけなら捨てる。
 * 言語が mermaid のコードは図の定義なので、本文に残さなかった内容の印にする
 */
const convertCode = (node: Code): ConvertedBlock[] => {
  if (node.lang?.toLowerCase() === "mermaid") return [OMITTED_CONTENT_MARK]
  const text = node.value.replace(/\n+$/, "")
  if (text.trim() === "") return []
  return node.lang ? [{ lang: node.lang, text, type: "code" }] : [{ text, type: "code" }]
}

/**
 * 文の終わりか、文の途中で切れていることを表す末尾の記号
 */
const SENTENCE_END_PATTERN = /[.!?:;,]["'”’)\]]*$/

/**
 * 箇条書きの項目の子の先頭が、後ろに段落が続く短い段落（項目の見出し）なら、その見出しのテキストを返す。そうでなければ null。
 * `- **The Handbook**`・`- [Vitest](https://vitest.dev/)`・`1. Whitebox: Unit Testing` の後ろに空行と説明の段落が続く形。
 * 先頭が本文に残さない段落（isDiscardedParagraph）なら null
 */
const findListItemLabel = (children: RootContent[], shouldDropLinkOnly: boolean): string | null => {
  const [first, second] = children
  if (first?.type !== "paragraph" || second?.type !== "paragraph") return null
  if (isDiscardedParagraph(first, shouldDropLinkOnly)) return null
  const text = convertPhrasingToText(first.children)
  const wordCount = text.split(" ").filter(Boolean).length
  return text && wordCount <= LIST_ITEM_LABEL_MAX_WORDS && !SENTENCE_END_PATTERN.test(text) ? text : null
}

/**
 * 箇条書きの項目・引用の子を変換する。続けて並んだ paragraph は 1 つの `type` のブロックにつなぎ（引用では GitHub の注記のマーカーを除き、注意書きの語の後ろに「:」を足す）、
 * それ以外の子（入れ子の list / code など）は再帰で変換する。入れ子の list は list_item として続けて並ぶ（1 段に平坦化）。
 * 画像を持つ段落は、そこまでの段落をつないだ後ろに本文に残さなかった内容の印を置く。本文に残さない段落（isDiscardedParagraph）は捨てる
 */
const convertContainerChildren = (
  children: RootContent[],
  type: "list_item" | "quote",
  shouldDropLinkOnly: boolean,
): ConvertedBlock[] => {
  const blocks: ConvertedBlock[] = []
  let paragraphTexts: string[] = []
  /**
   * ためた段落のテキストを 1 つの type のブロックにして blocks に足し、ためた段落を空にする。テキストが空なら足さない
   */
  const flushParagraphs = (): void => {
    const joinedText = normalizeProseText(paragraphTexts.join(" "))
    const text = type === "quote" ? addCalloutLabelColon(joinedText.replace(GITHUB_ALERT_MARKER_PATTERN, "")) : joinedText
    if (text) blocks.push({ text, type })
    paragraphTexts = []
  }
  for (const child of children) {
    if (child.type === "paragraph") {
      if (isDiscardedParagraph(child, shouldDropLinkOnly)) continue
      paragraphTexts.push(convertPhrasingToText(child.children))
      if (!hasImageContent(child)) continue
      flushParagraphs()
      blocks.push(OMITTED_CONTENT_MARK)
      continue
    }
    flushParagraphs()
    blocks.push(...convertNode(child))
  }
  flushParagraphs()
  return blocks
}

/**
 * 箇条書きの項目を list_item のブロックにする（入れ子の箇条書きは続く list_item に平坦化する）。
 * 先頭が項目の見出しなら、見出しのブロックに分けて後ろの段落の頭にくっつけない。見出しの後ろの項目の中に本文が残らなければ、見出しは出さない。
 * shouldDropLinkOnly なら、リンクだけの段落を落とす
 */
const convertListItem = (node: ListItem, shouldDropLinkOnly: boolean): ConvertedBlock[] => {
  const label = findListItemLabel(node.children, shouldDropLinkOnly)
  if (label === null) return convertContainerChildren(node.children, "list_item", shouldDropLinkOnly)
  const labelContentBlocks = convertContainerChildren(node.children.slice(1), "list_item", shouldDropLinkOnly)
  // 中身の無い見出しを残すと、一覧の外の段落がその見出しの中身とみなされるため
  if (labelContentBlocks.every((block) => block.type === "omitted")) return labelContentBlocks
  return [{ isListItemLabel: true, text: label, type: "heading" }, ...labelContentBlocks]
}

/**
 * 箇条書きの項目が、リンクだけの段落しか持たない（入れ子の箇条書きは見ない。コード・引用などを持てば false）かを判定する
 */
const isLinkOnlyListItem = (node: ListItem): boolean => {
  if (node.children.some((child) => child.type !== "paragraph" && child.type !== "list")) return false
  const paragraphs = node.children.filter((child): child is Paragraph => child.type === "paragraph")
  return paragraphs.length > 0 && paragraphs.every(isLinkOnlyParagraph)
}

/**
 * 箇条書きを list_item のブロックにする。リンクだけの項目は、すべての項目がリンクだけの一覧のときだけ落とす
 */
const convertList = (node: List): ConvertedBlock[] => {
  // 一覧の中にリンクでない項目があれば、リンクの付いた項目も一覧の中身の 1 つなので残す
  const isLinkList = node.children.every(isLinkOnlyListItem)
  return node.children.flatMap((item) => convertListItem(item, isLinkList))
}

/**
 * 引用を quote のブロックにする。リンクだけの段落は落とす
 */
const convertBlockquote = (node: Blockquote): ConvertedBlock[] => convertContainerChildren(node.children, "quote", true)

/**
 * HTML のノードを、テキストかメディアがあれば本文に残さなかった内容の印に、囲みのタグ・コメントだけなら空にする
 */
const convertHtml = (html: string): ConvertedBlock[] => (hasHtmlContent(html) ? [OMITTED_CONTENT_MARK] : [])

/**
 * JSX のコンポーネントのノードを変換する。文章を包むコンポーネント（PROSE_COMPONENT_NAMES）はタグだけ除いて中身を変換し、
 * それ以外のコンポーネントと、名前の無いもの（フラグメント `<>`）は中身ごと捨てて本文に残さなかった内容の印にする
 */
const convertJsxElement = (node: MdxJsxFlowElement): ConvertedBlock[] =>
  node.name !== null && PROSE_COMPONENT_NAMES.has(node.name) ? node.children.flatMap(convertNode) : [OMITTED_CONTENT_MARK]

/**
 * 本文のブロックを作るノード（引用・コード・見出し・箇条書き・文章を包む JSX のコンポーネント・段落）をブロックに変換する。
 * 内容があるのに本文に残さないノード（表・テキストかメディアのある HTML・文章を包むもの以外の JSX のコンポーネント）は本文に残さなかった内容の印にし、
 * image / thematicBreak / yaml / toml / definition / footnoteDefinition / MDX の ESM・式は捨てる
 */
const convertNode = (node: RootContent): ConvertedBlock[] => {
  switch (node.type) {
  case "blockquote":
    return convertBlockquote(node)
  case "code":
    return convertCode(node)
  case "heading":
    return convertHeading(node)
  case "html":
    return convertHtml(node.value)
  case "list":
    return convertList(node)
  case "listItem":
    return convertListItem(node, true)
  case "mdxJsxFlowElement":
    return convertJsxElement(node)
  case "paragraph":
    return convertParagraph(node)
  case "table":
    return [OMITTED_CONTENT_MARK]
  default:
    return []
  }
}

/**
 * mdast の木を、本文のブロックの列に変換し、本文に残さなかった内容の跡を除く。Markdown と HTML のどちらから作った mdast も同じ規則で変換する
 */
export const convertMdastToBlocks = (root: Root): DocumentBlock[] => removeLeftoverBlocks(root.children.flatMap(convertNode))
