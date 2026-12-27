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

const INLINE_CODE_PATTERN = /`[^`]*`/g

/**
 * 文に分けている間、インラインコードの代わりに置く印（`0`・`1` …）
 */
const INLINE_CODE_MARK_PATTERN = /`(\d+)`/g

/**
 * テキストを文に分ける。インラインコードの中（`printf 'Hello. World.'`）では区切らない
 */
const splitIntoSentences = (text: string): string[] => {
  const inlineCodes: string[] = []
  const maskedText = text.replace(INLINE_CODE_PATTERN, (inlineCode) => `\`${inlineCodes.push(inlineCode) - 1}\``)
  return maskedText
    .split(SENTENCE_BOUNDARY_PATTERN)
    .map((sentence) => sentence.replace(INLINE_CODE_MARK_PATTERN, (_, index: string) => inlineCodes[Number(index)]))
}

/**
 * 「:」の後ろに続くブロック（コード・箇条書きの項目・項目の見出し・引用と、残した「:」で終わる段落）かを判定する
 */
const isColonContinuation = (block: ConvertedBlock | undefined): boolean => {
  if (block === undefined || block.type === "omitted") return false
  if (block.type === "paragraph") return DANGLING_COLON_PATTERN.test(block.text)
  return block.type !== "heading" || block.isListItemLabel === true
}

/**
 * 図・表・動く例を指す語（below・the following・diagram・try it・this table・here's など）。「For example,」のような例示の語と、
 * 図でないものも指す「the image」（Docker のイメージ）・「the table」（DB のテーブル）は含めない。
 * 動詞の「figure out」と、木の上下を表す「below it」「above them」と、数の大小の「above 10 MB」も含めない
 */
const FIGURE_REFERENCE_PATTERN = /\b(?:(?:below|above)\b(?!\s+(?:(?:it|them)\b|\d))|the following|as shown|diagrams?|figures?\b(?!\s+out\b)|illustrations?|screenshots?|try it)\b|\b(?:this|following)\s+(?:images?|pictures?|charts?|graphs?|tables?|videos?|examples?|demos?)\b|\bthe\s+(?:pictures?|charts?|graphs?|videos?|examples?|demos?)\b|\bhere(?:['’]s| is| are)\b/i

/**
 * 「:」で終わる文の中の、後ろに続くはずだったもの（コード・図・例）を指す語。図を指す語のほかに this・these・like this・as follows・example など
 */
const COLON_REFERENCE_PATTERN = /\b(?:this|these|as follows|examples?|for instance|such as)\b/i

/**
 * 文の頭の、名詞の前に付いた This・These（「This option prevents …」）。前の文の話を受けていて、後ろに続くものを指さない。
 * 後ろが動詞の This・These（「This is how it looks」「These will be printed」）は含めない
 */
const LEADING_DEMONSTRATIVE_DETERMINER_PATTERN =
  /^(?:This|These)\s+(?!(?:is|are|was|were|will|would|can|could|should|may|might|must|does|do|has|have|looks?|shows?|means?|gives?|creates?|produces?|returns?|prints?|outputs?|renders?|displays?|generates?|yields?)\b)\w+/

/**
 * 「:」の直前が、後ろに目的語・補語が続かないと文にならない語（「… a simple page like:」「… versions are:」「… and you see:」）
 */
const INCOMPLETE_COLON_ENDING_PATTERN = /\b(?:a|an|are|as|at|be|by|for|from|in|include|includes|including|into|is|like|of|on|see|the|to|using|via|was|were|with):$/i

/**
 * 「For example:」「Run the server:」のように、後ろに続くものが無いと中身の無い短い文の語数の上限
 */
const COLON_FRAGMENT_MAX_WORDS = 5

/**
 * 「:」で終わる文が、後ろに続くはずだったものが無いと意味の通らない文（それを指す語を含むか、「:」の直前で文が切れているか、数語の断片）かを判定する
 */
const isLeadInSentence = (sentence: string): boolean =>
  FIGURE_REFERENCE_PATTERN.test(sentence) ||
  COLON_REFERENCE_PATTERN.test(sentence.replace(LEADING_DEMONSTRATIVE_DETERMINER_PATTERN, "")) ||
  INCOMPLETE_COLON_ENDING_PATTERN.test(sentence) ||
  sentence.split(" ").filter(Boolean).length <= COLON_FRAGMENT_MAX_WORDS

/**
 * 末尾が「:」なのに後ろに続くブロックが無いブロックを直した結果を返す。落とすなら undefined。
 * 段落の最後の文が後ろに続くはずだったものが無いと意味の通らない文（isLeadInSentence）か、箇条書きの項目・引用の最後の文が「:」の直前で切れていれば、
 * その文を落とし（1 文だけならブロックごと落とす）、それ以外は「:」を「.」にする。後ろに続くブロックがあるか、末尾が「:」でないブロックはそのまま返す
 */
const fixDanglingColonBlock = (block: ConvertedBlock, nextBlock: ConvertedBlock | undefined): ConvertedBlock | undefined => {
  if (block.type === "omitted" || block.type === "code" || block.type === "heading") return block
  if (!DANGLING_COLON_PATTERN.test(block.text) || isColonContinuation(nextBlock)) return block
  const sentences = splitIntoSentences(block.text)
  const lastSentence = sentences[sentences.length - 1]
  /**
   * 項目・引用は 1 文で中身を持つことが多く、文を落とすと項目ごと消えるため、「:」の直前で文が切れているときのほかは「:」だけを直す
   */
  const shouldDropLastSentence =
    block.type === "paragraph" ? isLeadInSentence(lastSentence) : INCOMPLETE_COLON_ENDING_PATTERN.test(lastSentence)
  if (!shouldDropLastSentence) return { ...block, text: block.text.replace(DANGLING_COLON_PATTERN, ".") }
  const text = sentences.slice(0, -1).join(" ")
  return text ? { ...block, text } : undefined
}

/**
 * 末尾が「:」なのに後ろに続くブロックが無い（次が本文に残さなかった内容の印・段落・項目の見出しでない見出し・文書の終わり）ブロックを、
 * fixDanglingColonBlock で直したブロックの列を返す
 */
const removeDanglingColonSentences = (blocks: ConvertedBlock[]): ConvertedBlock[] => {
  /**
   * 「Used by Pydantic:」のように「:」の段落が続く形では、後ろの段落を直した結果で前の段落の続きの有無が決まるため、後ろから直す
   */
  const reversedFixedBlocks: ConvertedBlock[] = []
  for (let index = blocks.length - 1; index >= 0; index--) {
    const fixedBlock = fixDanglingColonBlock(blocks[index], reversedFixedBlocks[reversedFixedBlocks.length - 1])
    if (fixedBlock !== undefined) reversedFixedBlocks.push(fixedBlock)
  }
  return reversedFixedBlocks.reverse()
}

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
    const originalSentences = splitIntoSentences(block.text)
    let sentences = blocks[index + 1]?.type === "omitted" ? dropTrailingFigureReferences(originalSentences) : originalSentences
    /**
     * 長い段落の最初の文を落とすと、後ろの文（「Instead, …」「But …」）が前の文を失うため。末尾の文を落とす前の文の数で比べる
     */
    if (blocks[index - 1]?.type === "omitted" && originalSentences.length <= DETACHABLE_PARAGRAPH_MAX_SENTENCES) {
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
