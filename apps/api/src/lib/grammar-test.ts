import { type GrammarAnswer, type GrammarTestAnswerItem, gradeGrammarAnswer } from "@repo/domain"
import type { ApiErrorDetail } from "@repo/errors"
import type { GrammarCatalogExercise, GrammarCatalogTest } from "@repo/grammar-content"

import type { GrammarActivity, GrammarTestSubmission } from "../repository"

export const GRAMMAR_TEST_ANSWER_ERROR_CODES = {
  duplicateExercise: "duplicate_exercise",
  invalidAnswer: "invalid_answer",
  missingExercise: "missing_exercise",
  unknownExercise: "unknown_exercise",
} as const

export type GrammarTestResultItem = {
  answer: GrammarAnswer
  exercise: GrammarCatalogExercise
  isCorrect: boolean
}

/**
 * 誤りは最初の 1 つで止めずに全部 details に入れる。items は採点した答えを中身の設問の順に並べたもの
 */
export const gradeGrammarTestAnswers = (
  test: GrammarCatalogTest,
  answers: readonly { answer: GrammarAnswer; exerciseKey: string }[],
): { details: ApiErrorDetail[]; items: GrammarTestAnswerItem[] } => {
  const exercisesByKey = new Map(test.exercises.map((exercise) => [exercise.key, exercise] as const))
  const itemsByKey = new Map<string, GrammarTestAnswerItem>()
  const answeredKeys = new Set<string>()
  const details: ApiErrorDetail[] = []

  for (const [index, { answer, exerciseKey }] of answers.entries()) {
    const path = ["answers", index]
    const exercise = exercisesByKey.get(exerciseKey)
    if (!exercise) {
      details.push({ code: GRAMMAR_TEST_ANSWER_ERROR_CODES.unknownExercise, message: "This exercise is not in the test", path })
      continue
    }
    if (answeredKeys.has(exerciseKey)) {
      details.push({ code: GRAMMAR_TEST_ANSWER_ERROR_CODES.duplicateExercise, message: "This exercise is answered twice", path })
      continue
    }
    answeredKeys.add(exerciseKey)
    const graded = gradeGrammarAnswer(exercise, answer)
    if (graded.kind === "invalid") {
      details.push({ code: GRAMMAR_TEST_ANSWER_ERROR_CODES.invalidAnswer, message: "The answer does not fit the exercise", path })
      continue
    }
    itemsByKey.set(exerciseKey, { answer, exerciseKey, isCorrect: graded.isCorrect })
  }

  for (const exercise of test.exercises) {
    if (!answeredKeys.has(exercise.key)) {
      details.push({ code: GRAMMAR_TEST_ANSWER_ERROR_CODES.missingExercise, message: `${exercise.key} is not answered`, path: ["answers"] })
    }
  }
  return { details, items: test.exercises.flatMap((exercise) => itemsByKey.get(exercise.key) ?? []) }
}

const isBetterGrammarTestSubmission = (submission: GrammarTestSubmission, best: GrammarTestSubmission): boolean =>
  submission.correctCount > best.correctCount
  || (submission.correctCount === best.correctCount && submission.exerciseCount < best.exerciseCount)

/**
 * 正答数で比べる。同じ正答数なら問題の数が少ない（正答率が高い）採点にし、教材の問題の数が変わっても合格の採点が同点の不合格に負けないようにする。
 * それも同じなら先の採点（submissions は id の順で渡す）
 */
export const findBestGrammarTestSubmission = (submissions: readonly GrammarTestSubmission[]): GrammarTestSubmission | null =>
  submissions.reduce<GrammarTestSubmission | null>(
    (best, submission) => (best === null || isBetterGrammarTestSubmission(submission, best) ? submission : best),
    null,
  )

/**
 * 今の中身にある設問だけを中身の順に並べる（消えた設問の答えは出さない）
 */
export const attachGrammarTestExercises = (test: GrammarCatalogTest, items: readonly GrammarTestAnswerItem[]): GrammarTestResultItem[] => {
  const itemsByKey = new Map(items.map((item) => [item.exerciseKey, item] as const))
  return test.exercises.flatMap((exercise) => {
    const item = itemsByKey.get(exercise.key)
    return item ? [{ answer: item.answer, exercise, isCorrect: item.isCorrect }] : []
  })
}

/**
 * kind = 'test' の行は CHECK で answer（{ items }）・correct_count・exercise_count が必ずあるが、型の上では NULL になりうるので確かめる。
 * 合わなければ壊れた行なので throw する（業務のエラーではない）
 */
export const convertActivityToTestSubmission = (activity: GrammarActivity): GrammarTestSubmission => {
  if (activity.kind !== "test" || activity.answer === null || !("items" in activity.answer)
    || activity.correctCount === null || activity.exerciseCount === null) {
    throw new Error(`Grammar activity is not a test submission: id=${activity.id}`)
  }
  return {
    id: activity.id,
    answerItems: activity.answer.items,
    clientActivityId: activity.clientActivityId,
    correctCount: activity.correctCount,
    exerciseCount: activity.exerciseCount,
    sectionKey: activity.sectionKey,
    studyDate: activity.studyDate,
    createdAt: activity.createdAt,
  }
}
