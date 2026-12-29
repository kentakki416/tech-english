import type { AttemptQuestion } from "@repo/api-schema"

/**
 * 次のまだの設問が、今の設問より後ろ（forward）か前（backward）か
 */
export type AdvanceDirection = "backward" | "forward"

/**
 * 設問の一覧と回答（設問 ID → 選んだ選択肢の添字）から、fromIndex の設問の次に答える設問を探す。
 * fromIndex より後ろのまだの設問の最初を、後ろに無ければ先頭からのまだの設問の最初を、添字と向きで返す。fromIndex の設問は答えていなくても数えず、ほかにまだの設問が無ければ null を返す
 */
export const findNextUnansweredQuestion = (
  questions: Pick<AttemptQuestion, "id">[],
  answers: Record<number, number>,
  fromIndex: number,
): { direction: AdvanceDirection, index: number } | null => {
  /**
   * 添字の設問にまだ答えていないかを判定する
   */
  const isUnanswered = (index: number) => answers[questions[index].id] === undefined
  const indexes = questions.map((_, index) => index)
  const forwardIndex = indexes.find(index => index > fromIndex && isUnanswered(index))
  if (forwardIndex !== undefined) return { direction: "forward", index: forwardIndex }
  const backwardIndex = indexes.find(index => index < fromIndex && isUnanswered(index))
  if (backwardIndex !== undefined) return { direction: "backward", index: backwardIndex }
  return null
}
