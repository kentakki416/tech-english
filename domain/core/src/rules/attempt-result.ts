import type { AnswerInput, GradedAnswer } from "../types/attempt"
import type { Question } from "../types/question"

/**
 * 挑戦にかかった時間（秒）を決める。クライアントが申告した activeSeconds を、0 〜 壁時計（提出時刻 − 開始時刻、秒の切り捨て）の範囲に切り詰めて返す。
 * 端末とサーバーの時計がずれて開始が未来になっていても 0 未満にはしない
 */
export const clampElapsedSeconds = (activeSeconds: number, startedAt: Date, now: Date): number =>
  Math.min(activeSeconds, Math.max(0, Math.floor((now.getTime() - startedAt.getTime()) / 1000)))

/**
 * 挑戦が制限時間を超えたかを判定する。かかった時間が制限時間より長ければ true で、ちょうどは超過ではない
 */
export const isOvertime = (elapsedSeconds: number, timeLimitSeconds: number): boolean => elapsedSeconds > timeLimitSeconds

/**
 * 挑戦の回答を採点する。全設問について設問の順に、選んだ選択肢と正誤を返し、正解の数も返す。
 * 回答が無い設問・null は不正解にし、設問に無い questionId の回答はエラーにせず無視する
 */
export const gradeAnswers = (
  questions: Pick<Question, "correctChoiceIndex" | "id">[],
  answers: AnswerInput[],
): { answers: GradedAnswer[]; correctCount: number } => {
  const selectedByQuestionId = new Map(answers.map((answer) => [answer.questionId, answer.selectedChoiceIndex]))
  const graded = questions.map((question): GradedAnswer => {
    const selectedChoiceIndex = selectedByQuestionId.get(question.id) ?? null
    return { isCorrect: selectedChoiceIndex === question.correctChoiceIndex, questionId: question.id, selectedChoiceIndex }
  })
  return { answers: graded, correctCount: graded.filter((answer) => answer.isCorrect).length }
}

/**
 * 提出後に設問の正解が直されたかを判定する。提出時に保存した正誤と、保存した回答をいまの正解で採点し直した正誤が食い違えば true。
 * 未回答はいまの正解でも不正解なので false
 */
export const hasAnswerKeyChanged = (
  storedAnswer: Pick<GradedAnswer, "isCorrect" | "selectedChoiceIndex">,
  correctChoiceIndex: number,
): boolean => storedAnswer.isCorrect !== (storedAnswer.selectedChoiceIndex === correctChoiceIndex)

/**
 * 挑戦で英文を読んだ速さ（WPM）を求める。英単語数 ÷ かかった分を四捨五入した整数を返し、かかった時間が 0 秒なら null
 */
export const calculateWordsPerMinute = (wordCount: number, elapsedSeconds: number): number | null =>
  elapsedSeconds === 0 ? null : Math.round((wordCount * 60) / elapsedSeconds)
