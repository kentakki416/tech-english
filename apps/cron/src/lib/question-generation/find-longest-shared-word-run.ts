import { type PassageBlock, splitIntoEnglishWords } from "@repo/domain"

export type SharedWordRun = {
  blockIndex: number
  /**
   * 小文字にした語の並び。インラインコードはバッククォートを含めて 1 語
   */
  words: string[]
}

/**
 * 本文と比べるために、文を小文字の語の並び（splitIntoEnglishWords。インラインコードは 1 語）にする。アポストロフィは ' にそろえる
 */
const splitIntoComparableWords = (text: string): string[] => splitIntoEnglishWords(text.toLowerCase().replace(/’/g, "'"))

/**
 * 2 つの単語の並びに共通する、連続した単語の並びのうち最も長いものを返す（共通の単語が無ければ []）
 */
const findLongestCommonRun = (words: string[], blockWords: string[]): string[] => {
  let longestLength = 0
  let longestEnd = 0
  let previousRow = new Array<number>(blockWords.length + 1).fill(0)
  for (let wordIndex = 1; wordIndex <= words.length; wordIndex++) {
    const currentRow = new Array<number>(blockWords.length + 1).fill(0)
    for (let blockWordIndex = 1; blockWordIndex <= blockWords.length; blockWordIndex++) {
      if (words[wordIndex - 1] !== blockWords[blockWordIndex - 1]) continue
      currentRow[blockWordIndex] = previousRow[blockWordIndex - 1] + 1
      if (currentRow[blockWordIndex] > longestLength) {
        longestLength = currentRow[blockWordIndex]
        longestEnd = wordIndex
      }
    }
    previousRow = currentRow
  }
  return words.slice(longestEnd - longestLength, longestEnd)
}

/**
 * 文（text）と本文の code 以外のブロックに共通する、連続した語の並びのうち最も長いものを、そのブロックの番号と一緒に返す。
 * 大文字小文字・記号・アポストロフィの字形（' と ’）の違いは見ず、インラインコードは中身によらず 1 語と数える。同じ長さなら前のブロックを返し、共通の語が無ければ null
 */
export const findLongestSharedWordRun = (text: string, blocks: PassageBlock[]): SharedWordRun | null => {
  const words = splitIntoComparableWords(text)
  let longest: SharedWordRun | null = null
  for (const [blockIndex, block] of blocks.entries()) {
    if (block.type === "code") continue
    const run = findLongestCommonRun(words, splitIntoComparableWords(block.text))
    if (run.length > (longest?.words.length ?? 0)) longest = { blockIndex, words: run }
  }
  return longest
}
