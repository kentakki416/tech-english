import type { GrammarExample } from "@repo/api-schema"

type ExampleSegments = GrammarExample["en_segments"]

export type ExampleCodeLine = {
  segments: ExampleSegments | null
  text: string
}

export type ExampleTextPart = {
  isCode: boolean
  text: string
}

export type ExampleTextSegment = {
  highlight: boolean
  parts: ExampleTextPart[]
}

type TextRange = {
  end: number
  start: number
}

/**
 * 和訳のインラインコード（splitInlineCode）と同じ条件にして、英文と和訳でコードになる所をそろえる
 */
const INLINE_CODE_PATTERN = /`[^`\n]+`/g

const joinExampleText = (segments: ExampleSegments): string => segments.map(segment => segment.text).join("")

/**
 * 例文の英文がそのまま入っている行だけに、学ぶ部分の印を付ける。英文が入っていない `code`（教材の検査で注意を出す）は印なしで出す
 */
export const buildExampleCodeLines = (example: Pick<GrammarExample, "code" | "en_segments">): ExampleCodeLine[] => {
  if (example.code === null) return []
  const plain = joinExampleText(example.en_segments)
  return example.code.split("\n").map(line => {
    const start = line.indexOf(plain)
    if (start < 0) return { segments: null, text: line }
    return {
      segments: [
        { highlight: false, text: line.slice(0, start) },
        ...example.en_segments,
        { highlight: false, text: line.slice(start + plain.length) },
      ].filter(segment => segment.text !== ""),
      text: line,
    }
  })
}

const findInlineCodeRanges = (text: string): TextRange[] =>
  [...text.matchAll(INLINE_CODE_PATTERN)].map(match => ({ end: match.index + match[0].length, start: match.index }))

/**
 * 英文全体の中で offset から始まる区切りの文字を、コードの範囲の端で切る。範囲の両端のバッククォートは捨てる
 */
const splitSegmentByInlineCode = (text: string, offset: number, codeRanges: TextRange[]): ExampleTextPart[] => {
  const end = offset + text.length
  const cuts = [...new Set([offset, end, ...codeRanges.flatMap(range => [range.start, range.start + 1, range.end - 1, range.end])])]
    .filter(cut => cut >= offset && cut <= end)
    .sort((a, b) => a - b)
  return cuts.slice(0, -1).flatMap((cut, index) => {
    const range = codeRanges.find(candidate => candidate.start <= cut && cut < candidate.end)
    if (range && (cut === range.start || cut === range.end - 1)) return []
    return [{ isCode: range !== undefined, text: text.slice(cut - offset, cuts[index + 1] - offset) }]
  })
}

/**
 * バッククォートの対は `[[ ]]` の区切りをまたぐ（`` The `[[legacy]]` option ``）ので、区切りごとでなく英文全体でコードの範囲を探す
 */
export const buildExampleTextSegments = (segments: ExampleSegments): ExampleTextSegment[] => {
  const codeRanges = findInlineCodeRanges(joinExampleText(segments))
  const textSegments: ExampleTextSegment[] = []
  let offset = 0
  for (const segment of segments) {
    const parts = splitSegmentByInlineCode(segment.text, offset, codeRanges)
    if (parts.length > 0) textSegments.push({ highlight: segment.highlight, parts })
    offset += segment.text.length
  }
  return textSegments
}

export const isExampleTextInCode = (codeLines: ExampleCodeLine[]): boolean => codeLines.some(line => line.segments !== null)
