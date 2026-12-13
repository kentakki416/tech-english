import type { ResultQuestion } from "@repo/api-schema"

export type EvidenceQuestion = Pick<ResultQuestion, "evidence" | "id" | "is_correct">

/**
 * 本文で根拠をハイライトする設問の ID と、本文の範囲（blockIndex のブロックのセグメントの [segmentStart, segmentEnd)）を返す。
 * 押して選んだ設問（chosenQuestionId）があればその設問、無ければ根拠のある最初の不正解の設問。どちらも無ければ null
 */
export const resolveEvidenceHighlight = (
  questions: EvidenceQuestion[],
  chosenQuestionId: number | null,
): { highlight: { blockIndex: number; segmentEnd: number; segmentStart: number }; questionId: number } | null => {
  const question = questions.find(item => item.id === chosenQuestionId && item.evidence !== null)
    ?? questions.find(item => !item.is_correct && item.evidence !== null)
  const evidence = question?.evidence
  if (!question || !evidence) return null
  return { highlight: { blockIndex: evidence.block_index, segmentEnd: evidence.segment_end, segmentStart: evidence.segment_start }, questionId: question.id }
}
