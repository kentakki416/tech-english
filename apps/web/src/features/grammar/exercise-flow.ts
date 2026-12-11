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
 * 節の設問の答えの記録を、api の並びに頼らず節の中身の設問の順（exerciseKeys）に並べ直す。中身に無い設問（教材から消えた設問）の記録は落とす
 */
export const sortExerciseRecords = (exerciseKeys: readonly string[], records: readonly ExerciseRecord[]): ExerciseRecord[] =>
  exerciseKeys.flatMap(key => records.filter(record => record.exercise_key === key))

/**
 * 節の練習問題で、次に出す問題の並びと段階を決める。まだ答えていない問題があれば 1 回目（first_pass）、無ければ解き直す問題で retry、
 * どちらも無ければ空の並びで ready
 */
export const buildExerciseQueue = ({
  completion,
  exerciseKeys,
}: {
  completion: GrammarSectionCompletionStateResponse
  exerciseKeys: readonly string[]
}): ExerciseQueue => {
  const unansweredKeys = exerciseKeys.filter(key => completion.unanswered_exercise_keys.includes(key))
  if (unansweredKeys.length > 0) return { keys: unansweredKeys, phase: "first_pass" }
  const retryKeys = exerciseKeys.filter(key => completion.retry_exercise_keys.includes(key))
  if (retryKeys.length > 0) return { keys: retryKeys, phase: "retry" }
  return { keys: [], phase: "ready" }
}

/**
 * 節の設問のうち、1 回以上答えた設問の数を数える
 */
const countAnsweredExercises = (exerciseKeys: readonly string[], records: readonly ExerciseRecord[]): number =>
  exerciseKeys.filter(key => records.some(record => record.exercise_key === key && record.answer_count > 0)).length

/**
 * 節の設問のうち、1 回目に間違えた設問（解き直す対象）の数と、そのうち解き直した（2 回以上答えた）数を返す
 */
const countRetryTargets = (exerciseKeys: readonly string[], records: readonly ExerciseRecord[]): { done: number, total: number } => {
  const retryTargets = records.filter(record => exerciseKeys.includes(record.exercise_key) && !record.first_is_correct)
  return { done: retryTargets.filter(record => record.answer_count >= 2).length, total: retryTargets.length }
}

/**
 * 何問目か・答え終えた数・全体の数から、進み具合の位置（「解き直し 2 / 3」のような文字を含む）を作る
 */
const buildExercisePosition = ({ current, done, prefix = "", total }: { current: number, done: number, prefix?: string, total: number }): ExercisePosition =>
  ({ current, done, label: `${prefix}${current} / ${total}`, total })

/**
 * 1 回目・解き直しの段階での進み具合の位置を作る。1 回目は答えた設問の数、解き直しは解き直した数を数え、
 * 帯が出ている間は答えた問題を、答えている間は次に答える問題を何問目に入れる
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
  const currentOffset = isFeedback ? 0 : 1
  if (phase === "first_pass") {
    const answeredCount = countAnsweredExercises(exerciseKeys, records)
    return buildExercisePosition({ current: answeredCount + currentOffset, done: answeredCount, total: exerciseKeys.length })
  }
  const { done, total } = countRetryTargets(exerciseKeys, records)
  return buildExercisePosition({ current: done + currentOffset, done, prefix: "解き直し ", total })
}

/**
 * 答えの帯の次へ進むボタンの文を決める。次も 1 回目の問題なら「次の問題へ」、1 回目を終えて解き直しへ移るときは「間違えた問題を解き直す」、
 * 解き直しの続きは「次の問題へ」、出す問題が無ければ「次へ」
 */
const describeNextStep = (queue: ExerciseQueue, feedbackPhase: AnsweringPhase): string => {
  if (queue.phase === "first_pass") return "次の問題へ"
  if (queue.phase === "retry") return feedbackPhase === "first_pass" ? "間違えた問題を解き直す" : "次の問題へ"
  return "次へ"
}

/**
 * 節の練習問題の今の画面の状態（答えている・答えの帯・完了できる・完了済み・復習を終えた）と、進み具合の位置を決める。
 * 完了済みの節を解き直す（復習。reviewIndex は節の順の位置）ときは節の順に 1 問ずつ出し、そうでなければ api の completion から 1 回目 → 解き直しの順に出す。
 * 完了できるかは api の completion で決め、帯が出ている間は、返事で completion が変わっても帯の問題のままにする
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
    const position = buildExercisePosition({ current: reviewIndex + 1, done: feedback ? reviewIndex + 1 : reviewIndex, total: exerciseKeys.length })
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

/**
 * 節をまだ完了できない理由の文（「あと N 問答えると完了できます」など）を返す。まだ答えていない問題も解き直す問題も無ければ null
 */
export const describeCompletionBlocker = (completion: GrammarSectionCompletionStateResponse): string | null => {
  const unansweredCount = completion.unanswered_exercise_keys.length
  const retryCount = completion.retry_exercise_keys.length
  if (unansweredCount > 0 && retryCount > 0) return `あと ${unansweredCount} 問答え、間違えた ${retryCount} 問をもう一度解くと完了できます`
  if (unansweredCount > 0) return `あと ${unansweredCount} 問答えると完了できます`
  if (retryCount > 0) return `間違えた ${retryCount} 問をもう一度解くと完了できます`
  return null
}

/**
 * 設問の答えの記録に、答えた結果を足した新しい記録を返す。初めて答えた設問は行を足して 1 回目の正誤をその答えで決め、
 * 2 回目からは答えた回数と最後の答えだけを変える（1 回目の正誤は変えない）
 */
export const applyAnswerToRecords = (
  records: readonly ExerciseRecord[],
  { answer, exerciseKey, result }: { answer: GrammarAnswerResponse, exerciseKey: string, result: GrammarAnswerResultResponse },
): ExerciseRecord[] => {
  const existingRecord = records.find(record => record.exercise_key === exerciseKey)
  if (!existingRecord) {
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

/**
 * 節の設問のうち、1 回目で正解した設問の数を数える
 */
export const countFirstCorrect = (exerciseKeys: readonly string[], records: readonly ExerciseRecord[]): number =>
  records.filter(record => exerciseKeys.includes(record.exercise_key) && record.first_is_correct).length

/**
 * 答えた設問の結果の一覧に出す記録を、節の順に並べて返す。今答えている問題の記録（解き直しなら前の答えと正しい答え）は、答えるまで外す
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
