import type { ConvertedBlock, DocumentBlock } from "./convert-mdast-to-blocks"

/**
 * 末尾の「:」。GitHub の絵文字のショートコード（`Happy hacking :rocket:`）の閉じの「:」は除く
 */
const DANGLING_COLON_PATTERN = /(?<!:[\w+-]+):$/

/**
 * 文の区切り。「.」「!」「?」（後ろの引用符・括弧を含む）の後ろの空白で、次の文が大文字・数字・引用符・括弧・インラインコードで始まるもの。
 * 略語（e.g.・i.e.・etc.・vs.・cf.）の後ろでは区切らない
 */
const SENTENCE_BOUNDARY_PATTERN = /(?<=[.!?]["'”’)\]]*)(?<!\b(?:[Ee]\.g|[Ii]\.e|etc|vs|cf)\.)\s+(?=["'“‘(`[]?[A-Z0-9])/

/**
 * テキストを文に分ける
 */
const splitIntoSentences = (text: string): string[] => text.split(SENTENCE_BOUNDARY_PATTERN)

/**
 * テキストの最後の文を除いた残りを返す。1 文だけなら空
 */
const removeLastSentence = (text: string): string => splitIntoSentences(text).slice(0, -1).join(" ")

/**
 * 「:」の後ろに続くブロック（コード・箇条書きの項目・項目の見出し・引用と、残した「:」で終わる段落）かを判定する
 */
const isColonContinuation = (block: ConvertedBlock | undefined): boolean => {
  if (block === undefined || block.type === "omitted") return false
  if (block.type === "paragraph") return DANGLING_COLON_PATTERN.test(block.text)
  return block.type !== "heading" || block.isListItemLabel === true
}

/**
 * 末尾が「:」なのに後ろに続くブロックが無い（次が本文に残さなかった内容の印・段落・項目の見出しでない見出し・文書の終わり）ブロックを直す。
 * 段落は最後の文を落とし（1 文だけなら段落ごと落とす）、箇条書きの項目・引用は「:」を「.」にする。後ろから順に、直した後の次のブロックで判定する
 */
const removeDanglingColonSentences = (blocks: ConvertedBlock[]): ConvertedBlock[] =>
  /**
   * 「Used by Pydantic:」のように「:」の段落が続く形では、後ろの段落を直した結果で前の段落の続きの有無が決まるため、後ろから直す
   */
  blocks.reduceRight<ConvertedBlock[]>((fixedBlocks, block) => {
    if (block.type === "omitted" || block.type === "code" || block.type === "heading") return [block, ...fixedBlocks]
    if (!DANGLING_COLON_PATTERN.test(block.text) || isColonContinuation(fixedBlocks[0])) return [block, ...fixedBlocks]
    /**
     * 項目・引用は 1 文で中身を持つことが多く、文を落とすと項目ごと消えるため、「:」だけを直す
     */
    if (block.type !== "paragraph") return [{ ...block, text: block.text.replace(DANGLING_COLON_PATTERN, ".") }, ...fixedBlocks]
    const text = removeLastSentence(block.text)
    return text ? [{ ...block, text }, ...fixedBlocks] : fixedBlocks
  }, [])

/**
 * 図・表・動く例を指す語（below・the following・diagram・try it・this table・here's など）。「For example,」のような例示の語と、
 * 図でないものも指す「the image」（Docker のイメージ）・「the table」（DB のテーブル）は含めない
 */
const FIGURE_REFERENCE_PATTERN = /\b(?:below|above|the following|as shown|diagrams?|figures?|illustrations?|screenshots?|try it)\b|\b(?:this|following)\s+(?:images?|pictures?|charts?|graphs?|tables?|videos?|examples?|demos?)\b|\bthe\s+(?:pictures?|charts?|graphs?|videos?|examples?|demos?)\b|\bhere(?:['’]s| is| are)\b/i

/**
 * 後ろの段落と離れても意味の通る文の数の上限。すぐ後の段落は、これ以下の文の段落だけを落とす対象にする
 */
const DETACHABLE_PARAGRAPH_MAX_SENTENCES = 2

/**
 * 文の列の先頭から、図・表・動く例を指す文を続けて除いた残りを返す
 */
const dropLeadingFigureReferences = (sentences: string[]): string[] => {
  const firstKeptIndex = sentences.findIndex((sentence) => !FIGURE_REFERENCE_PATTERN.test(sentence))
  return firstKeptIndex === -1 ? [] : sentences.slice(firstKeptIndex)
}

/**
 * 文の列の末尾から、図・表・動く例を指す文を続けて除いた残りを返す
 */
const dropTrailingFigureReferences = (sentences: string[]): string[] =>
  dropLeadingFigureReferences([...sentences].reverse()).reverse()

/**
 * 本文に残さなかった内容の印のすぐ前の段落は、末尾から続けてそれを指す語を含む文を落とす。
 * すぐ後の段落は、DETACHABLE_PARAGRAPH_MAX_SENTENCES 文以下のときだけ、先頭から続けてそれを指す語を含む文を落とす。文が無くなれば段落ごと落とす。
 * 印から離れた文は落とさない
 */
const removeFigureReferenceSentences = (blocks: ConvertedBlock[]): ConvertedBlock[] =>
  blocks.flatMap((block, index): ConvertedBlock[] => {
    if (block.type !== "paragraph") return [block]
    let sentences = splitIntoSentences(block.text)
    if (blocks[index + 1]?.type === "omitted") sentences = dropTrailingFigureReferences(sentences)
    /**
     * 長い段落の最初の文を落とすと、後ろの文（「Instead, …」「But …」）が前の文を失うため
     */
    if (blocks[index - 1]?.type === "omitted" && sentences.length <= DETACHABLE_PARAGRAPH_MAX_SENTENCES) {
      sentences = dropLeadingFigureReferences(sentences)
    }
    const text = sentences.join(" ")
    return text ? [{ ...block, text }] : []
  })

/**
 * 列の要素が本文のブロック（本文に残さなかった内容の印でない）かを判定する
 */
const isDocumentBlock = (block: ConvertedBlock): block is DocumentBlock => block.type !== "omitted"

/**
 * 見出しの階層を返す。深さの無い見出し（箇条書きの項目の見出し）は、どの見出しよりも下の階層にする
 */
const findHeadingLevel = (block: DocumentBlock): number => block.headingDepth ?? Number.POSITIVE_INFINITY

/**
 * index の見出しの後ろ、次の同じか上の階層の見出しまでに、見出しでないブロックがあるかを判定する
 */
const hasSectionContent = (blocks: DocumentBlock[], index: number): boolean => {
  const level = findHeadingLevel(blocks[index])
  for (const block of blocks.slice(index + 1)) {
    if (block.type !== "heading") return true
    if (findHeadingLevel(block) <= level) return false
  }
  return false
}

/**
 * 中身の無い見出し（次の同じか上の階層の見出しまでに見出しでないブロックが無いもの）を落とす。
 * 中身が図・ロゴ・ショートコードだけで、それを除いて空になった節の見出し
 */
const removeEmptyHeadings = (blocks: DocumentBlock[]): DocumentBlock[] =>
  blocks.filter((block, index) => block.type !== "heading" || hasSectionContent(blocks, index))

/**
 * 本文に残さなかった内容（図・表・コードの実行例など）の跡を除き、本文のブロックの列にする
 */
export const removeLeftoverBlocks = (blocks: ConvertedBlock[]): DocumentBlock[] =>
  removeEmptyHeadings(removeFigureReferenceSentences(removeDanglingColonSentences(blocks)).filter(isDocumentBlock))
