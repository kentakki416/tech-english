import type { PassageBlock } from "../types/passage"
import type { ExtractedSentence } from "../types/sentence"

/**
 * これより長い文は単語の前後を残して … で切る
 */
const MAX_SENTENCE_LENGTH = 240

/**
 * 長い文を切るとき、単語の前に残す文字数の目安
 */
const CONTEXT_BEFORE_LENGTH = 100

const ELLIPSIS = "…"

/**
 * インラインコード（改行を含まない、対になったバッククォート）。この中の . では文を区切らない
 */
const INLINE_CODE_PATTERN = /`[^`\n]+`/g

/**
 * 文の終わりの記号の直後に空白があれば、そこで文が切れる。記号の後に閉じ引用符・閉じ括弧が続くときは、
 * その後の空白に続く語が小文字で始まらないときだけ切れる（閉じる記号までを前の文に入れる）。
 * 小文字で始まる語が続くのは、文の途中の引用・括弧（show "Reconnecting..." instead of）のため
 */
const SENTENCE_END_PATTERN = /[.!?](?:(?=\s)|["'”’)\]]+(?=\s+[^\sa-z]))/g

/**
 * 文の終わりに見えるが区切らない略語（小文字で比べる）
 */
const ABBREVIATIONS = ["e.g.", "i.e.", "etc.", "vs."]

/**
 * 本文の文の終わりの位置（SENTENCE_END_PATTERN が当たった記号の次の index。閉じ引用符・閉じ括弧を挟むときはその次）を並べる。
 * 文の終わりの記号がインラインコードの中にあるものと、略語（ABBREVIATIONS）の終わりのものは除く
 */
const findSentenceEnds = (text: string): number[] => {
  const codeRanges = [...text.matchAll(INLINE_CODE_PATTERN)].map((match) => ({
    end: match.index + match[0].length,
    start: match.index,
  }))
  return [...text.matchAll(SENTENCE_END_PATTERN)]
    .filter((match) => {
      const markEnd = match.index + 1
      return !codeRanges.some((range) => range.start < markEnd && markEnd <= range.end)
        && !ABBREVIATIONS.some((abbreviation) => text.slice(0, markEnd).toLowerCase().endsWith(abbreviation))
    })
    .map((match) => match.index + match[0].length)
}

const INLINE_CODE_OR_WORD_PATTERN = new RegExp(`${INLINE_CODE_PATTERN.source}|[A-Za-z0-9]+(?:['’][A-Za-z0-9]+)*`, "g")

/**
 * 英文を語の並びにする。英単語は英数字の並び（don't のように間のアポストロフィは含め、ハイフン・ピリオドでは切る）、
 * インラインコードは中身によらずバッククォートを含めて 1 語にする。空白と記号は区切りで、語には入らない
 */
export const splitIntoEnglishWords = (text: string): string[] => text.match(INLINE_CODE_OR_WORD_PATTERN) ?? []

/**
 * ブロックの文ごとに語の数を数え、語のある文の語の数を並べる
 */
const listSentenceWordCounts = (blocks: Pick<PassageBlock, "text" | "type">[]): number[] =>
  blocks
    .flatMap((block) => {
      const sentenceStarts = [0, ...findSentenceEnds(block.text)]
      return sentenceStarts.map((start, index) => splitIntoEnglishWords(block.text.slice(start, sentenceStarts[index + 1])).length)
    })
    .filter((wordCount) => wordCount > 0)

/**
 * 本文の文の平均の長さ（1 文あたりの語の数。語は splitIntoEnglishWords で数え、小数第 1 位に丸める）を求める。
 * 段落と引用の文を数え、それが無いときだけ箇条書きの項目を数える。見出しと code は数えない。語のある文が無ければ 0
 */
export const calculateAverageSentenceLength = (blocks: Pick<PassageBlock, "text" | "type">[]): number => {
  const paragraphWordCounts = listSentenceWordCounts(blocks.filter((block) => block.type === "paragraph" || block.type === "quote"))
  // 箇条書きの項目は「URL.」のような短い語句が多く、文として数えると箇条書きの多い本文の平均が大きく下がる
  const sentenceWordCounts = paragraphWordCounts.length > 0
    ? paragraphWordCounts
    : listSentenceWordCounts(blocks.filter((block) => block.type === "list_item"))
  if (sentenceWordCounts.length === 0) return 0
  const totalWords = sentenceWordCounts.reduce((sum, wordCount) => sum + wordCount, 0)
  return Math.round((totalWords / sentenceWordCounts.length) * 10) / 10
}

/**
 * 単語の位置 [start, end) を含む 1 文を本文から切り出し、ブロックの中での文の位置と、切り出した文の中での単語の位置も返す。
 * 前後の空白は除き、MAX_SENTENCE_LENGTH より長ければ単語の前後を残して … で切る
 */
export const extractSentence = (text: string, range: { end: number; start: number }): ExtractedSentence => {
  const sentenceEnds = findSentenceEnds(text)
  const startCandidates = sentenceEnds.filter((end) => end <= range.start)
  const rawStart = startCandidates.length > 0 ? startCandidates[startCandidates.length - 1] : 0
  const rawEnd = sentenceEnds.find((end) => end >= range.end) ?? text.length
  const rawSentence = text.slice(rawStart, rawEnd)
  const sentenceStart = rawStart + (rawSentence.length - rawSentence.trimStart().length)
  const sentence = text.slice(sentenceStart, rawEnd).trimEnd()
  const highlightStart = range.start - sentenceStart
  const highlightEnd = range.end - sentenceStart
  if (sentence.length <= MAX_SENTENCE_LENGTH) {
    return { blockEndOffset: sentenceStart + sentence.length, blockStartOffset: sentenceStart, highlightEnd, highlightStart, text: sentence }
  }

  const cutStart = Math.max(0, Math.min(highlightStart - CONTEXT_BEFORE_LENGTH, sentence.length - MAX_SENTENCE_LENGTH))
  const cutEnd = Math.min(sentence.length, cutStart + MAX_SENTENCE_LENGTH)
  const prefix = cutStart > 0 ? ELLIPSIS : ""
  const suffix = cutEnd < sentence.length ? ELLIPSIS : ""
  return {
    blockEndOffset: sentenceStart + cutEnd,
    blockStartOffset: sentenceStart + cutStart,
    highlightEnd: highlightEnd - cutStart + prefix.length,
    highlightStart: highlightStart - cutStart + prefix.length,
    text: `${prefix}${sentence.slice(cutStart, cutEnd)}${suffix}`,
  }
}
