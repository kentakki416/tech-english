import type { GrammarExample } from "@repo/api-schema"

import { formatScrollRegionLabel } from "@/libs/format"
import { attachAdjacentPunctuationToCode, type InlineCodeTextPart, type PunctuationAttachedPart } from "@/libs/inline-code"

import { GRAMMAR_SOURCE_LABELS } from "./grammar-labels"

type ExampleSegments = GrammarExample["en_segments"]

export type ExampleCodeLine = {
  segments: ExampleSegments | null
  text: string
}

export type ExampleTextPart = InlineCodeTextPart & {
  highlight: boolean
}

type TextRange = {
  end: number
  start: number
}

/**
 * 和訳のインラインコード（splitInlineCode）と同じ条件にして、英文と和訳でコードになる所をそろえる
 */
const INLINE_CODE_PATTERN = /`[^`\n]+`/g

/**
 * 例文の英文の区切り（en_segments）をつないで、1 つの英文にする
 */
const joinExampleText = (segments: ExampleSegments): string => segments.map(segment => segment.text).join("")

/**
 * 例文のコード（code）を行に分け、英文がそのまま入っている行だけを、学ぶ部分の印（en_segments の highlight）を付けた区切りにする。
 * 英文が入っていない行は segments を null にし、code が無ければ空の配列を返す
 */
export const buildExampleCodeLines = (example: Pick<GrammarExample, "code" | "en_segments">): ExampleCodeLine[] => {
  if (example.code === null) return []
  const exampleText = joinExampleText(example.en_segments)
  return example.code.split("\n").map(line => {
    const exampleStart = line.indexOf(exampleText)
    if (exampleStart < 0) return { segments: null, text: line }
    return {
      segments: [
        { highlight: false, text: line.slice(0, exampleStart) },
        ...example.en_segments,
        { highlight: false, text: line.slice(exampleStart + exampleText.length) },
      ].filter(segment => segment.text !== ""),
      text: line,
    }
  })
}

/**
 * 文字列の中のインラインコード（バッククォートで囲んだ所）の範囲を、両端のバッククォートを含めて返す
 */
const findInlineCodeRanges = (text: string): TextRange[] =>
  [...text.matchAll(INLINE_CODE_PATTERN)].map(match => ({ end: match.index + match[0].length, start: match.index }))

/**
 * 英文全体の中で offset から始まる区切りの文字を、コードの範囲の端で切り、コードかどうかの印を付けた部分の並びにする。範囲の両端のバッククォートは捨てる
 */
const splitSegmentByInlineCode = (text: string, offset: number, codeRanges: TextRange[]): InlineCodeTextPart[] => {
  const segmentEnd = offset + text.length
  const cutOffsets = [...new Set([offset, segmentEnd, ...codeRanges.flatMap(codeRange => [codeRange.start, codeRange.start + 1, codeRange.end - 1, codeRange.end])])]
    .filter(cut => cut >= offset && cut <= segmentEnd)
    .sort((a, b) => a - b)
  return cutOffsets.slice(0, -1).flatMap((cut, index) => {
    const codeRange = codeRanges.find(candidate => candidate.start <= cut && cut < candidate.end)
    if (codeRange && (cut === codeRange.start || cut === codeRange.end - 1)) return []
    return [{ isCode: codeRange !== undefined, text: text.slice(cut - offset, cutOffsets[index + 1] - offset) }]
  })
}

/**
 * 例文の英文の区切り（学ぶ部分の印付き）を、インラインコードとそれ以外の部分に分け、元の区切りの印を付けた部分の並びにする。バッククォートは捨て、文字の無い部分は除く。
 * コードの直前の開き括弧と直後の閉じ括弧・句読点は、学ぶ部分の印の内と外をまたいでも、元の部分の印のままコードの部分の before・after に移す
 */
export const buildExampleTextParts = (segments: ExampleSegments): PunctuationAttachedPart<ExampleTextPart>[] => {
  // バッククォートの対は `[[ ]]` の区切りをまたぐ（`` The `[[legacy]]` option ``）ので、区切りごとでなく英文全体でコードの範囲を探す
  const codeRanges = findInlineCodeRanges(joinExampleText(segments))
  const parts: ExampleTextPart[] = []
  let offset = 0
  for (const segment of segments) {
    parts.push(...splitSegmentByInlineCode(segment.text, offset, codeRanges).map(part => ({ ...part, highlight: segment.highlight })))
    offset += segment.text.length
  }
  // 学ぶ部分の印の外の句点（`` [[… `Cache-Control: no-store`]]. ``）も移さないと、コードの箱の後ろで句点だけが行頭に残る
  return attachAdjacentPunctuationToCode(parts)
}

/**
 * 例文のコードの行のどれかに、英文がそのまま入っているかを返す
 */
export const isExampleTextInCode = (codeLines: ExampleCodeLine[]): boolean => codeLines.some(line => line.segments !== null)

/**
 * 例文のコードの箱を読み上げで見分ける名前を、出典の名前と学ぶ部分（en_segments の highlight）の語から「コード：コードのコメント・are cleared」の形で作る
 */
export const buildExampleCodeLabel = (example: Pick<GrammarExample, "en_segments" | "source">): string =>
  formatScrollRegionLabel("コード", [
    GRAMMAR_SOURCE_LABELS[example.source],
    ...example.en_segments.filter(segment => segment.highlight).map(segment => segment.text),
  ])
