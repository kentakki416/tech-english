import type { GrammarAnswerResponse, GrammarChapter, GrammarPublicExercise, LearningActivityRewards } from "@repo/api-schema"

import type { LumiReactionContent } from "@/features/learning-reward/completion-reaction"
import { BOARD_HREF, type ResultLink } from "@/features/learning-reward/path-progress"

import { isAnswerForExercise } from "./exercise-text"

/**
 * 読解の解答の途中経過と同じ 24 時間。翌日に続きから受けても、前日に読んだ内容を忘れていない長さ
 */
const GRAMMAR_TEST_PROGRESS_TTL_MS = 24 * 60 * 60 * 1000

export type GrammarTestAnswers = Readonly<Record<string, GrammarAnswerResponse>>

export type GrammarTestSubmitAnswer = {
  answer: GrammarAnswerResponse
  exercise_key: string
}

export type TestResultActions = {
  primary: ResultLink
  secondary: ResultLink[]
}

export type GrammarTestChapter = Pick<GrammarChapter, "number" | "title">

export const countAnsweredTestExercises = (exerciseKeys: readonly string[], answers: GrammarTestAnswers): number =>
  exerciseKeys.filter(key => answers[key] !== undefined).length

export const canSubmitGrammarTest = (exerciseKeys: readonly string[], answers: GrammarTestAnswers): boolean =>
  exerciseKeys.length > 0 && countAnsweredTestExercises(exerciseKeys, answers) === exerciseKeys.length

export const describeTestSubmitBlocker = (exerciseKeys: readonly string[], answers: GrammarTestAnswers): string | null => {
  const unanswered = exerciseKeys.length - countAnsweredTestExercises(exerciseKeys, answers)
  return unanswered === 0 ? null : `あと ${unanswered} 問答えると採点できます`
}

/**
 * 端末に保存した番号は、教材が直って問題が減っていると範囲の外になる
 */
export const clampTestIndex = (index: number, exerciseCount: number): number =>
  Math.min(Math.max(0, Math.trunc(index)), Math.max(0, exerciseCount - 1))

export const findFirstUnansweredIndex = (exerciseKeys: readonly string[], answers: GrammarTestAnswers): number | null => {
  const index = exerciseKeys.findIndex(key => answers[key] === undefined)
  return index === -1 ? null : index
}

/**
 * null は答えを消す（並べ替えの語を戻した・穴埋めを空にした）
 */
export const updateTestAnswer = (answers: GrammarTestAnswers, exerciseKey: string, answer: GrammarAnswerResponse | null): GrammarTestAnswers => {
  if (answer !== null) return { ...answers, [exerciseKey]: answer }
  return Object.fromEntries(Object.entries(answers).filter(([key]) => key !== exerciseKey))
}

export const buildTestSubmitAnswers = (exerciseKeys: readonly string[], answers: GrammarTestAnswers): GrammarTestSubmitAnswer[] =>
  exerciseKeys.flatMap(key => {
    const answer = answers[key]
    return answer ? [{ answer, exercise_key: key }] : []
  })

export const formatTestScore = ({ correctCount, exerciseCount }: { correctCount: number, exerciseCount: number }): string =>
  `${correctCount} / ${exerciseCount}`

export const formatTestRate = ({ correctCount, exerciseCount }: { correctCount: number, exerciseCount: number }): string =>
  exerciseCount === 0 ? "0%" : `${Math.round((correctCount / exerciseCount) * 100)}%`

/**
 * 分母は前回の採点の時点の問題の数（教材の更新で今の問題の数と違うことがある）
 */
export const describeLastTestSubmission = ({
  correctCount,
  exerciseCount,
  submittedDateLabel,
}: {
  correctCount: number
  exerciseCount: number
  submittedDateLabel: string
}): string => `前回 ${formatTestScore({ correctCount, exerciseCount })}（${submittedDateLabel}）`

export const describeTestAnsweredCount = ({ answeredCount, exerciseCount }: { answeredCount: number, exerciseCount: number }): string =>
  `${exerciseCount} 問中 ${answeredCount} 問に答えています`

/**
 * 合格は api の判定（この回の合格）をそのまま使い、web で正答率から決めない
 */
export const resolveGrammarTestReaction = ({
  chapter,
  correctCount,
  exerciseCount,
  isPassed,
}: {
  chapter: GrammarTestChapter
  correctCount: number
  exerciseCount: number
  isPassed: boolean
}): LumiReactionContent => {
  const chapterLabel = `${chapter.number} 章 ${chapter.title}`
  if (exerciseCount > 0 && correctCount === exerciseCount) {
    return { alt: "全問正解して跳ねて喜ぶルミ", heading: "全問正解", message: `${chapterLabel}をすべて身に付けました`, motion: "celebrate" }
  }
  if (isPassed) {
    return { alt: "合格して跳ねて喜ぶルミ", heading: "合格です", message: `${chapterLabel}の章末テストに合格しました`, motion: "cheer" }
  }
  return { alt: "うなずいて手を握り、励ますルミ", heading: "おつかれさまでした", message: "解説を読んで、もう一度挑戦しましょう", motion: "encourage" }
}

export const describeNextChapterUp = (nextChapter: GrammarTestChapter | null): string | null =>
  nextChapter === null ? null : `次は ${nextChapter.number} 章 ${nextChapter.title} の ${nextChapter.number}-1 から`

/**
 * マスが埋まったらボードに戻るのを主にし、次の章（無ければ章のトップ）を補助に回す。
 * 「もう一度受ける」はリンクではなく状態を戻すボタンなので、ここには入れない
 */
export const resolveTestResultActions = ({
  chapterHref,
  nextChapter,
  rewards,
}: {
  chapterHref: string
  nextChapter: ResultLink | null
  rewards: LearningActivityRewards
}): TestResultActions => {
  const chapterTop = { href: chapterHref, label: "章のトップへ" }
  const afterTest = nextChapter ?? chapterTop
  if (rewards.path.completed_tiles.length > 0) return { primary: { href: BOARD_HREF, label: "ボードに戻る" }, secondary: [afterTest] }
  return { primary: afterTest, secondary: nextChapter ? [chapterTop] : [] }
}

/**
 * 初めての採点（受ける前の最高点が無い）は更新と言わない
 */
export const isNewGrammarTestBest = ({
  correctCount,
  previousBestCorrectCount,
}: {
  correctCount: number
  previousBestCorrectCount: number | null
}): boolean => previousBestCorrectCount !== null && correctCount > previousBestCorrectCount

/**
 * 教材が直って問題が消えた・形式や選択肢が変わった保存は、残すと回答済みに数えたまま採点が通らなくなるので捨てる
 */
export const isGrammarTestProgressFresh = ({
  exercises,
  now,
  savedAnswers,
  savedAt,
}: {
  exercises: readonly GrammarPublicExercise[]
  now: number
  savedAnswers: GrammarTestAnswers
  savedAt: number
}): boolean =>
  now - savedAt < GRAMMAR_TEST_PROGRESS_TTL_MS
  && Object.entries(savedAnswers).every(([key, answer]) => {
    const exercise = exercises.find(candidate => candidate.key === key)
    return exercise !== undefined && isAnswerForExercise(exercise, answer)
  })

export const forTesting = { GRAMMAR_TEST_PROGRESS_TTL_MS }
