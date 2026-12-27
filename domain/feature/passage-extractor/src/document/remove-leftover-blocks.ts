import type { ConvertedBlock, DocumentBlock } from "./convert-mdast-to-blocks"

/**
 * 末尾の「:」。GitHub の絵文字のショートコード（`Happy hacking :rocket:`）の閉じの「:」は除く
 */
const DANGLING_COLON_PATTERN = /(?<!:[\w+-]+):$/

/**
 * 文の区切り。「.」「!」「?」（後ろの引用符・括弧を含む）の後ろの空白で、次の文が大文字・数字・引用符・括弧・インラインコードで始まるもの
 */
const SENTENCE_BOUNDARY_PATTERN = /(?<=[.!?]["'”’)\]]*)\s+(?=["'“‘(`[]?[A-Z0-9])/

/**
 * テキストを文に分ける
 */
const splitIntoSentences = (text: string): string[] => text.split(SENTENCE_BOUNDARY_PATTERN)

/**
 * テキストの最後の文を除いた残りを返す。1 文だけなら空
 */
const removeLastSentence = (text: string): string => splitIntoSentences(text).slice(0, -1).join(" ")

/**
 * 「:」の後ろに続くブロック（コード・箇条書きの項目・項目の見出し・引用）かを判定する
 */
const isColonContinuation = (block: ConvertedBlock | undefined): boolean =>
  block?.type === "code"
  || block?.type === "list_item"
  || block?.type === "quote"
  || (block?.type === "heading" && block.isListItemLabel === true)

/**
 * 末尾が「:」なのに後ろに続くブロックが無い（次が本文に残さなかった内容の印・段落・項目の見出しでない見出し・文書の終わり）ブロックを直す。
 * 段落は最後の文を落とし（1 文だけなら段落ごと落とす）、箇条書きの項目・引用は項目の中身を残すため「:」を「.」にする
 */
const removeDanglingColonSentences = (blocks: ConvertedBlock[]): ConvertedBlock[] =>
  blocks.flatMap((block, index): ConvertedBlock[] => {
    if (block.type === "omitted" || block.type === "code" || block.type === "heading") return [block]
    if (!DANGLING_COLON_PATTERN.test(block.text) || isColonContinuation(blocks[index + 1])) return [block]
    if (block.type !== "paragraph") return [{ ...block, text: block.text.replace(DANGLING_COLON_PATTERN, ".") }]
    const text = removeLastSentence(block.text)
    return text ? [{ ...block, text }] : []
  })

/**
 * 列の要素が本文のブロック（本文に残さなかった内容の印でない）かを判定する
 */
const isDocumentBlock = (block: ConvertedBlock): block is DocumentBlock => block.type !== "omitted"

/**
 * 本文に残さなかった内容（図・表・コードの実行例など）の跡を除き、本文のブロックの列にする
 */
export const removeLeftoverBlocks = (blocks: ConvertedBlock[]): DocumentBlock[] =>
  removeDanglingColonSentences(blocks).filter(isDocumentBlock)
