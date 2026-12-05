import type {
  GetGrammarSectionProgressResponse,
  GrammarAnswerResponse,
  GrammarAnswerResultResponse,
  GrammarSectionCompletionStateResponse,
} from "@repo/api-schema"

export type ExerciseRecord = GetGrammarSectionProgressResponse["exercises"][number]

export type ExercisePhase = "first_pass" | "ready" | "retry"

export type AnsweringPhase = "first_pass" | "retry" | "review"

export type ExerciseQueue = {
  keys: string[]
  phase: ExercisePhase
}

export type ExerciseFeedback = {
  answer: GrammarAnswerResponse
  exerciseKey: string
  phase: AnsweringPhase
  result: GrammarAnswerResultResponse
}

/**
 * current は何問目か（帯が出ている間は答えた問題）、done は答え終えた数（進み具合のバーの値）
 */
export type ExercisePosition = {
  current: number
  done: number
  label: string
  total: number
}

export type ExerciseFlowState =
  | { exerciseKey: string, kind: "answering", phase: AnsweringPhase, position: ExercisePosition }
  | { feedback: ExerciseFeedback, kind: "feedback", nextLabel: string, position: ExercisePosition }
  | { kind: "completed" }
  | { kind: "ready" }
  | { kind: "review_done" }

/**
 * api の並びに頼らず節の中身の順に並べ、中身に無い設問（教材から消えた設問）の記録は落とす
 */
export const sortExerciseRecords = (exerciseKeys: readonly string[], records: readonly ExerciseRecord[]): ExerciseRecord[] =>
  exerciseKeys.flatMap(key => records.filter(record => record.exercise_key === key))

export const buildExerciseQueue = ({
  completion,
  exerciseKeys,
}: {
  completion: GrammarSectionCompletionStateResponse
  exerciseKeys: readonly string[]
}): ExerciseQueue => {
  const unanswered = exerciseKeys.filter(key => completion.unanswered_exercise_keys.includes(key))
  if (unanswered.length > 0) return { keys: unanswered, phase: "first_pass" }
  const retry = exerciseKeys.filter(key => completion.retry_exercise_keys.includes(key))
  if (retry.length > 0) return { keys: retry, phase: "retry" }
  return { keys: [], phase: "ready" }
}

const countAnswered = (exerciseKeys: readonly string[], records: readonly ExerciseRecord[]): number =>
  exerciseKeys.filter(key => records.some(record => record.exercise_key === key && record.answer_count > 0)).length

const countRetryTargets = (exerciseKeys: readonly string[], records: readonly ExerciseRecord[]): { done: number, total: number } => {
  const targets = records.filter(record => exerciseKeys.includes(record.exercise_key) && !record.first_is_correct)
  return { done: targets.filter(record => record.answer_count >= 2).length, total: targets.length }
}

const buildPosition = ({ current, done, prefix = "", total }: { current: number, done: number, prefix?: string, total: number }): ExercisePosition =>
  ({ current, done, label: `${prefix}${current} / ${total}`, total })

/**
 * 帯が出ている間は答えた問題を数に入れ、答えている間は次に答える問題を数に入れる
 */
const buildQueuePosition = ({
  exerciseKeys,
  isFeedback,
  phase,
  records,
}: {
  exerciseKeys: readonly string[]
  isFeedback: boolean
  phase: "first_pass" | "retry"
  records: readonly ExerciseRecord[]
}): ExercisePosition => {
  const offset = isFeedback ? 0 : 1
  if (phase === "first_pass") {
    const answered = countAnswered(exerciseKeys, records)
    return buildPosition({ current: answered + offset, done: answered, total: exerciseKeys.length })
  }
  const { done, total } = countRetryTargets(exerciseKeys, records)
  return buildPosition({ current: done + offset, done, prefix: "解き直し ", total })
}

const describeNextStep = (queue: ExerciseQueue, feedbackPhase: AnsweringPhase): string => {
  if (queue.phase === "first_pass") return "次の問題へ"
  if (queue.phase === "retry") return feedbackPhase === "first_pass" ? "間違えた問題を解き直す" : "次の問題へ"
  return "次へ"
}

/**
 * 完了の条件は api の completion で決め、ここでは出す順と n / N だけを決める。
 * 帯が出ている間は、返事で completion が変わっても帯の問題のままにする。reviewIndex は完了済みの節を解き直す（復習）ときの、節の順の位置
 */
export const resolveExerciseFlowState = ({
  completedAt,
  completion,
  exerciseKeys,
  feedback,
  records,
  reviewIndex,
}: {
  completedAt: string | null
  completion: GrammarSectionCompletionStateResponse
  exerciseKeys: readonly string[]
  feedback: ExerciseFeedback | null
  records: readonly ExerciseRecord[]
  reviewIndex: number | null
}): ExerciseFlowState => {
  if (reviewIndex !== null) {
    const position = buildPosition({ current: reviewIndex + 1, done: feedback ? reviewIndex + 1 : reviewIndex, total: exerciseKeys.length })
    if (feedback) {
      const isLast = reviewIndex + 1 >= exerciseKeys.length
      return { feedback, kind: "feedback", nextLabel: isLast ? "解き終える" : "次の問題へ", position }
    }
    const exerciseKey = exerciseKeys[reviewIndex]
    return exerciseKey ? { exerciseKey, kind: "answering", phase: "review", position } : { kind: "review_done" }
  }
  if (completedAt !== null) return { kind: "completed" }
  const queue = buildExerciseQueue({ completion, exerciseKeys })
  if (feedback) {
    const phase = feedback.phase === "retry" ? "retry" : "first_pass"
    const position = buildQueuePosition({ exerciseKeys, isFeedback: true, phase, records })
    return { feedback, kind: "feedback", nextLabel: describeNextStep(queue, feedback.phase), position }
  }
  const [exerciseKey] = queue.keys
  if (queue.phase === "ready" || !exerciseKey) return { kind: "ready" }
  const position = buildQueuePosition({ exerciseKeys, isFeedback: false, phase: queue.phase, records })
  return { exerciseKey, kind: "answering", phase: queue.phase, position }
}

export const describeCompletionBlocker = (completion: GrammarSectionCompletionStateResponse): string | null => {
  const unanswered = completion.unanswered_exercise_keys.length
  const retry = completion.retry_exercise_keys.length
  if (unanswered > 0 && retry > 0) return `あと ${unanswered} 問答え、間違えた ${retry} 問をもう一度解くと完了できます`
  if (unanswered > 0) return `あと ${unanswered} 問答えると完了できます`
  if (retry > 0) return `間違えた ${retry} 問をもう一度解くと完了できます`
  return null
}

/**
 * 初めて答えた設問は行を足し、1 回目の正誤はその答えで決める。2 回目からは 1 回目の正誤を変えない
 */
export const applyAnswerToRecords = (
  records: readonly ExerciseRecord[],
  { answer, exerciseKey, result }: { answer: GrammarAnswerResponse, exerciseKey: string, result: GrammarAnswerResultResponse },
): ExerciseRecord[] => {
  const existing = records.find(record => record.exercise_key === exerciseKey)
  if (!existing) {
    return [
      ...records,
      { answer_count: 1, exercise_key: exerciseKey, first_is_correct: result.is_correct, last_answer: answer, last_result: result },
    ]
  }
  return records.map(record =>
    record.exercise_key === exerciseKey
      ? { ...record, answer_count: record.answer_count + 1, last_answer: answer, last_result: result }
      : record)
}

export const countFirstCorrect = (exerciseKeys: readonly string[], records: readonly ExerciseRecord[]): number =>
  records.filter(record => exerciseKeys.includes(record.exercise_key) && record.first_is_correct).length

/**
 * 答えている問題の結果（解き直しなら前の答えと正しい答え）は、答えるまで一覧から外す。帯が出た後と完了の後は含める
 */
export const listAnsweredRecords = ({
  exerciseKeys,
  flow,
  records,
}: {
  exerciseKeys: readonly string[]
  flow: ExerciseFlowState
  records: readonly ExerciseRecord[]
}): ExerciseRecord[] =>
  sortExerciseRecords(exerciseKeys, records).filter(record => flow.kind !== "answering" || record.exercise_key !== flow.exerciseKey)
