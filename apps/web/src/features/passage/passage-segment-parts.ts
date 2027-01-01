import type { PassageSegmentResponse } from "@repo/api-schema"

import { attachAdjacentPunctuationToCode, type PunctuationAttachedPart } from "@/libs/inline-code"

/**
 * 本文の段落の部品。セグメント 1 つで、key は段落の中のセグメントの添字、isEvidence は根拠の範囲に入るとき true
 */
export type PassageSegmentPart = PassageSegmentResponse & {
  isCode: boolean
  isEvidence: boolean
  key: number
}

/**
 * 部品の連なり。isEvidence なら、連なりの部品は全部（コードの部品は前後に移した約物も）根拠の範囲に入る
 */
export type PassageSegmentGroup = {
  isEvidence: boolean
  parts: PunctuationAttachedPart<PassageSegmentPart>[]
}

/**
 * 段落のセグメントを、インラインコードの直前の開き括弧と直後の閉じ括弧・句読点をコードの部品の before・after に移した部品の並びにし、
 * 根拠の範囲 evidence（セグメントの添字の [start, end)）に入る部品の連なりと、入らない部品の連なりに分けて返す。
 * 約物は根拠の範囲で分ける前に段落全体でコードに移すので、範囲の境がコードと約物の間にあっても、約物はコードと同じ部品に残る。
 * そのコードの部品は範囲に一部だけ入るので、入らない方の連なりに置き、before・コード・after のそれぞれの isEvidence で範囲を表す
 */
export const groupPassageSegmentParts = (segments: PassageSegmentResponse[], evidence: { end: number, start: number } | null): PassageSegmentGroup[] => {
  const parts = attachAdjacentPunctuationToCode(segments.map((segment, index) => ({
    ...segment,
    isCode: segment.kind === "code",
    isEvidence: evidence !== null && index >= evidence.start && index < evidence.end,
    key: index,
  })))
  const groups: PassageSegmentGroup[] = []
  for (const part of parts) {
    const isWhollyEvidence = part.isEvidence && (part.before?.isEvidence ?? true) && (part.after?.isEvidence ?? true)
    const lastGroup = groups.at(-1)
    if (lastGroup && lastGroup.isEvidence === isWhollyEvidence) lastGroup.parts.push(part)
    else groups.push({ isEvidence: isWhollyEvidence, parts: [part] })
  }
  return groups
}
