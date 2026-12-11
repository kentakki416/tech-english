import type { List, Nodes, PhrasingContent, Root, RootContent, Table } from "mdast"
import type { ContainerDirective, LeafDirective } from "mdast-util-directive"
import remarkDirective from "remark-directive"
import remarkGfm from "remark-gfm"
import remarkParse from "remark-parse"
import { unified } from "unified"

import {
  GRAMMAR_NOTE_TONES,
  type GrammarCatalogBlock,
  type GrammarCatalogExample,
  type GrammarCatalogFigure,
  type GrammarCatalogInlineBlock,
  type GrammarCatalogRun,
  type GrammarNoteTone,
} from "@repo/domain"

import { type ContentIssue, createContentError } from "../builder/content-issue"

/**
 * 変換の間に見つけたエラーと、使った例文・図の ID を集める（関数の戻り値に出さないため）
 */
type ConvertContext = {
  examples: ReadonlyMap<string, GrammarCatalogExample>
  figures: ReadonlyMap<string, GrammarCatalogFigure>
  firstLine: number
  headingCount: number
  issues: ContentIssue[]
  usedExampleIds: Set<string>
  usedFigureIds: Set<string>
  where: string
}

/**
 * 本文の中の行番号から、エラーの場所（`{ファイル}:{行}行`）を作る。行が分からなければファイルだけを返す
 */
const locateBodyLine = (context: ConvertContext, bodyLineNumber: number | undefined): string =>
  /**
   * remark の行は本文の中の行なので、本文の 1 行目のファイルの行を足して、エディタの行番号と合わせる
   */
  bodyLineNumber === undefined ? context.where : `${context.where}:${bodyLineNumber + context.firstLine - 1}行`

/**
 * 本文の行に使えない記法があることを、unsupported_syntax のエラーとして context.issues に足す
 */
const reportUnsupportedLine = (context: ConvertContext, bodyLineNumber: number | undefined, label: string): void => {
  context.issues.push(createContentError("unsupported_syntax", locateBodyLine(context, bodyLineNumber), `使えない記法: ${label}`))
}

/**
 * Markdown の木のノードに使えない記法があることを、ノードの開始行の unsupported_syntax のエラーとして context.issues に足す
 */
const reportUnsupported = (context: ConvertContext, node: { position?: { start: { line: number } } }, label: string): void =>
  reportUnsupportedLine(context, node.position?.start.line, label)

/**
 * 続く文字の並び（run）のうち、太字とコードの別が同じものをつないで 1 つにする
 */
const mergeRuns = (runs: GrammarCatalogRun[]): GrammarCatalogRun[] =>
  runs.reduce<GrammarCatalogRun[]>((merged, run) => {
    const lastRun = merged[merged.length - 1]
    if (lastRun && lastRun.bold === run.bold && lastRun.code === run.code) {
      return [...merged.slice(0, -1), { ...lastRun, text: lastRun.text + run.text }]
    }
    return [...merged, run]
  }, [])

/**
 * 段落の中のノード（文字・インラインコード・太字）を、カタログの文字の並び（run）にする。bold は太字の中か。
 * 斜体・リンクなど使えない記法と本文の [[ ]] は、エラーを context.issues に足す
 */
const convertPhrasing = (nodes: PhrasingContent[], context: ConvertContext, bold = false): GrammarCatalogRun[] =>
  mergeRuns(
    nodes.flatMap((node): GrammarCatalogRun[] => {
      switch (node.type) {
      case "text": {
        const highlightIndex = node.value.indexOf("[[")
        if (highlightIndex >= 0 && node.position) {
          /**
           * 段落の text は複数の行にまたがるので、`[[` より前の改行の数を足して、`[[` のある行を指す
           */
          const lineNumber = node.position.start.line + node.value.slice(0, highlightIndex).split("\n").length - 1
          context.issues.push(createContentError("highlight_in_body", locateBodyLine(context, lineNumber), "本文に [[ ]] は使えない（例文の en だけ）"))
        }
        return [{ bold, code: false, text: node.value }]
      }
      case "inlineCode":
        return [{ bold, code: true, text: node.value }]
      case "strong":
        return convertPhrasing(node.children, context, true)
      case "emphasis":
        reportUnsupported(context, node, "斜体")
        return []
      case "link":
      case "linkReference":
        reportUnsupported(context, node, "リンク")
        return []
      default:
        reportUnsupported(context, node, node.type)
        return []
      }
    }),
  )

/**
 * 文字の並び（run）の文字をつないだ文字列を返す
 */
const convertRunsToText = (runs: GrammarCatalogRun[]): string => runs.map((run) => run.text).join("")

/**
 * 箇条書きのノードを、カタログの箇条書きのブロックにする。入れ子や 2 段落以上の項目は、エラーを足して空の項目にする
 */
const convertList = (node: List, context: ConvertContext): GrammarCatalogInlineBlock => ({
  items: node.children.map((item) => {
    const [paragraph, ...rest] = item.children
    if (paragraph?.type !== "paragraph" || rest.length > 0) {
      reportUnsupported(context, item, "箇条書きの入れ子か、2 段落以上の項目")
      return []
    }
    return convertPhrasing(paragraph.children, context)
  }),
  ordered: node.ordered === true,
  type: "list",
})

/**
 * 表のノードを、カタログの表のブロック（1 行目を見出しの行）にする
 */
const convertTable = (node: Table, context: ConvertContext): GrammarCatalogBlock => {
  const [headerRow, ...bodyRows] = node.children
  return {
    header: headerRow.children.map((cell) => convertPhrasing(cell.children, context)),
    rows: bodyRows.map((row) => row.children.map((cell) => convertPhrasing(cell.children, context))),
    type: "table",
  }
}

/**
 * ディレクティブの id 属性（`{#id}`）を返す。無ければ null
 */
const findDirectiveId = (node: ContainerDirective | LeafDirective): string | null => node.attributes?.id ?? null

/**
 * ディレクティブの属性が key のほかに無いかを判定する（属性が無いときも true）
 */
const hasOnlyAttribute = (node: ContainerDirective | LeafDirective, key: string): boolean =>
  Object.keys(node.attributes ?? {}).every((attributeKey) => attributeKey === key)

/**
 * `::example{#id}`・`::figure{#id}` を frontmatter の例文・図のブロックにして、使った ID を context に記録する。
 * ほかの名前・ラベル・id 以外の属性は使えない記法として、frontmatter に無い ID は reference_not_found としてエラーを足す
 */
const convertReference = (node: LeafDirective, context: ConvertContext): GrammarCatalogBlock[] => {
  if (node.name !== "example" && node.name !== "figure") {
    reportUnsupported(context, node, `::${node.name}`)
    return []
  }
  if (node.children.length > 0 || !hasOnlyAttribute(node, "id")) {
    reportUnsupported(context, node, `::${node.name} のラベル（[...]）か id 以外の属性`)
  }
  const id = findDirectiveId(node)
  if (node.name === "example") {
    const example = id ? context.examples.get(id) : undefined
    if (!example || !id) {
      context.issues.push(createContentError("reference_not_found", locateBodyLine(context, node.position?.start.line), `例文 ${id ?? "(id なし)"} が frontmatter に無い`))
      return []
    }
    context.usedExampleIds.add(id)
    return [{ example, type: "example" }]
  }
  const figure = id ? context.figures.get(id) : undefined
  if (!figure || !id) {
    context.issues.push(createContentError("reference_not_found", locateBodyLine(context, node.position?.start.line), `図 ${id ?? "(id なし)"} が frontmatter に無い`))
    return []
  }
  context.usedFigureIds.add(id)
  return [{ figure, type: "figure" }]
}

/**
 * 値が囲みの種類（GRAMMAR_NOTE_TONES）のどれかかを判定し、GrammarNoteTone に絞り込む
 */
const isNoteTone = (value: string | null | undefined): value is GrammarNoteTone =>
  (GRAMMAR_NOTE_TONES as readonly (string | null | undefined)[]).includes(value)

/**
 * `:::note{tone="..."}` の囲みを、カタログの囲みのブロックにする。中は段落と箇条書きだけを変換する。
 * note 以外の名前・使えない tone は空にし、ラベル・tone 以外の属性・段落と箇条書き以外の中身とともに、使えない記法としてエラーを足す
 */
const convertNote = (node: ContainerDirective, context: ConvertContext): GrammarCatalogBlock[] => {
  const tone = node.attributes?.tone
  if (node.name !== "note" || !isNoteTone(tone)) {
    reportUnsupported(context, node, `:::${node.name}`)
    return []
  }
  const [firstChild] = node.children
  /**
   * remark-directive は `:::note[題]` のラベルを、data.directiveLabel の付いた先頭の段落にする
   */
  const hasLabel = firstChild?.type === "paragraph" && firstChild.data?.directiveLabel === true
  if (hasLabel || !hasOnlyAttribute(node, "tone")) {
    reportUnsupported(context, node, ":::note のラベル（[...]）か tone 以外の属性")
  }
  const blocks = node.children.flatMap((child): GrammarCatalogInlineBlock[] => {
    if (child.type === "paragraph") return [{ runs: convertPhrasing(child.children, context), type: "paragraph" }]
    if (child.type === "list") return [convertList(child, context)]
    reportUnsupported(context, child, `:::note の中の ${child.type}`)
    return []
  })
  return [{ blocks, tone, type: "note" }]
}

/**
 * 本文の最上位のノードを、カタログのブロックにする。見出しは ## と ### だけで、出てきた順に `heading-{番号}` のアンカーを振る。
 * 使えない記法はエラーを足して空にする
 */
const convertNode = (node: RootContent, context: ConvertContext): GrammarCatalogBlock[] => {
  switch (node.type) {
  case "heading": {
    /**
     * 段落の次の行に空行を挟まずに `---`・`-` を書くと、remark は段落をまるごと下線の見出しにする。下線の見出しは 2 行以上、`##` の見出しは 1 行になる
     */
    if (node.position && node.position.start.line !== node.position.end.line) {
      reportUnsupported(context, node, "下線（--- や ===）の見出し")
      return []
    }
    if (node.depth !== 2 && node.depth !== 3) {
      reportUnsupported(context, node, "見出しは ## と ### だけ")
      return []
    }
    const text = convertRunsToText(convertPhrasing(node.children, context))
    if (text === "" || text.trimStart() !== text) {
      reportUnsupported(context, node, "文字が無いか、空白で始まる見出し")
      return []
    }
    context.headingCount += 1
    return [{ anchor: `heading-${context.headingCount}`, level: node.depth, text, type: "heading" }]
  }
  case "paragraph":
    return [{ runs: convertPhrasing(node.children, context), type: "paragraph" }]
  case "list":
    return [convertList(node, context)]
  case "table":
    return [convertTable(node, context)]
  case "code":
    return [{ lang: node.lang ?? null, text: node.value, type: "code" }]
  case "leafDirective":
    return convertReference(node, context)
  case "containerDirective":
    return convertNote(node, context)
  case "blockquote":
    reportUnsupported(context, node, "引用（>）")
    return []
  default:
    reportUnsupported(context, node, node.type)
    return []
  }
}

/**
 * start から end までの行番号を並べる
 */
const listLineNumbers = (start: number, end: number): number[] => Array.from({ length: end - start + 1 }, (_, index) => start + index)

/**
 * Markdown の木のノードを、自分と子孫をすべて前順に並べる
 */
const listNodes = (node: Nodes): Nodes[] => {
  const children: Nodes[] = "children" in node ? node.children : []
  return [node, ...children.flatMap(listNodes)]
}

const HEADING_DIRECTIVE_NODE_TYPES: ReadonlySet<Nodes["type"]> = new Set(["containerDirective", "heading", "leafDirective", "textDirective"])

const HEADING_MARK_PATTERN = /^[#＃]/

/**
 * 見出し・ディレクティブの書き損じの行を、使えない記法として context.issues に足す。
 * remark が見出し・ディレクティブ・コードと読まなかった行のうち、`#`・`＃` か `:` で始まるもの（note を閉じる `:::` は除く）を書き損じとする
 */
const reportMalformedLines = (body: string, root: Root, context: ConvertContext): void => {
  const nodes = listNodes(root)
  const codeLineNumbers = new Set(
    nodes.flatMap((node) => (node.type === "code" && node.position ? listLineNumbers(node.position.start.line, node.position.end.line) : [])),
  )
  /**
   * 行の先頭から見出し・ディレクティブが始まる行は、木の側（`convertNode`・`convertPhrasing`）で検査するので重ねない
   */
  const headingDirectiveStartPositions = new Set(
    nodes.flatMap((node) => (HEADING_DIRECTIVE_NODE_TYPES.has(node.type) && node.position ? [`${node.position.start.line}:${node.position.start.column}`] : [])),
  )
  /**
   * remark は `##形`・`##　形`（全角の空白）・`＃＃　形`（全角の ＃）・`:::note {tone="tip"}`（`{` の前に空白）を見出しやディレクティブと読まずに段落の文字にするので、
   * 木を見ても見つからない。そのため行で見る
   */
  body.split("\n").forEach((line, index) => {
    const lineNumber = index + 1
    const trimmed = line.trim()
    const firstColumn = line.length - line.trimStart().length + 1
    /**
     * 正しい形の見出しとディレクティブはかならず木に入るので、ここに来る正しい行は note を閉じる `:::` だけ
     */
    if (codeLineNumbers.has(lineNumber) || headingDirectiveStartPositions.has(`${lineNumber}:${firstColumn}`) || trimmed === ":::") return
    if (HEADING_MARK_PATTERN.test(trimmed)) {
      reportUnsupportedLine(context, lineNumber, "見出しと読めない # で始まる行（半角の ## か ### の後に半角の空白を入れる）")
    } else if (trimmed.startsWith(":")) {
      reportUnsupportedLine(context, lineNumber, "ディレクティブと読めない : で始まる行（::example{#id} のように空白を入れずに書く）")
    }
  })
}

/**
 * 節の本文の Markdown を、カタログのブロックに変換する。使えない記法・参照の誤り・本文で使われていない例文と図をエラーとして返す
 */
export const convertMarkdownToBlocks = ({
  body,
  examples,
  figures,
  firstLine,
  where,
}: {
  body: string
  examples: ReadonlyMap<string, GrammarCatalogExample>
  figures: ReadonlyMap<string, GrammarCatalogFigure>
  firstLine: number
  where: string
}): { blocks: GrammarCatalogBlock[], issues: ContentIssue[] } => {
  const context: ConvertContext = {
    examples,
    figures,
    firstLine,
    headingCount: 0,
    issues: [],
    usedExampleIds: new Set(),
    usedFigureIds: new Set(),
    where,
  }
  const root = unified().use(remarkParse).use(remarkGfm).use(remarkDirective).parse(body)
  const blocks = root.children.flatMap((node) => convertNode(node, context))
  reportMalformedLines(body, root, context)
  const unusedReferenceIssues = [
    ...[...examples.keys()]
      .filter((id) => !context.usedExampleIds.has(id))
      .map((id) => createContentError("reference_unused", where, `例文 ${id} が本文で使われていない`)),
    ...[...figures.keys()]
      .filter((id) => !context.usedFigureIds.has(id))
      .map((id) => createContentError("reference_unused", where, `図 ${id} が本文で使われていない`)),
  ]
  return { blocks, issues: [...context.issues, ...unusedReferenceIssues] }
}
