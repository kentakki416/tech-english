import type {
  GrammarAnswerResponse,
  GrammarChapter,
  GrammarPublicExercise,
  GrammarTestResultItemResponse,
  LearningActivityRewards,
  SubmitGrammarTestRequest,
} from "@repo/api-schema"

import type { LumiReactionContent } from "@/features/learning-reward/completion-reaction"
import { BOARD_HREF, type ResultLink } from "@/features/learning-reward/path-progress"

/**
 * 読解の解答の途中経過と同じ 24 時間。翌日に続きから受けても、前日に読んだ内容を忘れていない長さ
 */
const GRAMMAR_TEST_PROGRESS_TTL_MS = 24 * 60 * 60 * 1000

export type GrammarTestAnswers = Readonly<Record<string, GrammarAnswerResponse>>

export type GrammarTestSubmitAnswer = SubmitGrammarTestRequest["answers"][number]

export type TestResultActions = {
  primary: ResultLink
  secondary: ResultLink[]
}

export type GrammarTestChapter = Pick<GrammarChapter, "number" | "title">

/**
 * 章末テストの答えから、問題（exerciseKey）の答えを返す。答えていなければ undefined。
 * 問題のキーは教材が決める任意の文字列なので、`constructor` のような継承した名前を答えと取り違えないよう、自分の値だけを見る
 */
export const findTestAnswer = (answers: GrammarTestAnswers, exerciseKey: string): GrammarAnswerResponse | undefined =>
  Object.hasOwn(answers, exerciseKey) ? answers[exerciseKey] : undefined

/**
 * 章末テストの問題のうち、答えた問題の数を数える
 */
export const countAnsweredTestExercises = (exerciseKeys: readonly string[], answers: GrammarTestAnswers): number =>
  exerciseKeys.filter(key => findTestAnswer(answers, key) !== undefined).length

/**
 * 章末テストを採点に出せるか（問題が 1 つ以上あり、全部に答えたか）を返す
 */
export const canSubmitGrammarTest = (exerciseKeys: readonly string[], answers: GrammarTestAnswers): boolean =>
  exerciseKeys.length > 0 && countAnsweredTestExercises(exerciseKeys, answers) === exerciseKeys.length

/**
 * 章末テストをまだ採点に出せない理由の文（「あと N 問答えると採点できます」）を返す。全部に答えていれば null
 */
export const describeTestSubmitBlocker = (exerciseKeys: readonly string[], answers: GrammarTestAnswers): string | null => {
  const unansweredCount = exerciseKeys.length - countAnsweredTestExercises(exerciseKeys, answers)
  return unansweredCount === 0 ? null : `あと ${unansweredCount} 問答えると採点できます`
}

/**
 * 章末テストの今の問題の番号を、0 から最後の問題までに収める。端末に保存した番号は、教材が直って問題が減っていると範囲の外になる
 */
export const clampTestIndex = (index: number, exerciseCount: number): number =>
  Math.min(Math.max(0, Math.trunc(index)), Math.max(0, exerciseCount - 1))

/**
 * 章末テストで、最初に答えていない問題の番号を返す。全部に答えていれば null
 */
export const findFirstUnansweredIndex = (exerciseKeys: readonly string[], answers: GrammarTestAnswers): number | null => {
  const index = exerciseKeys.findIndex(key => findTestAnswer(answers, key) === undefined)
  return index === -1 ? null : index
}

/**
 * 章末テストの答えに、問題（exerciseKey）の答えを入れた新しい答えを返す。answer が null なら答えを消す（並べ替えの語を戻した・穴埋めを空にした）
 */
export const updateTestAnswer = (answers: GrammarTestAnswers, exerciseKey: string, answer: GrammarAnswerResponse | null): GrammarTestAnswers => {
  if (answer !== null) return { ...answers, [exerciseKey]: answer }
  return Object.fromEntries(Object.entries(answers).filter(([key]) => key !== exerciseKey))
}

/**
 * 章末テストの答えを、問題の順に採点のリクエストの answers の形にする。答えていない問題は入れない
 */
export const buildTestSubmitAnswers = (exerciseKeys: readonly string[], answers: GrammarTestAnswers): GrammarTestSubmitAnswer[] =>
  exerciseKeys.flatMap(key => {
    const answer = findTestAnswer(answers, key)
    return answer ? [{ answer, exercise_key: key }] : []
  })

/**
 * 章末テストの点を「正解の数 / 問題の数」にする
 */
export const formatTestScore = ({ correctCount, exerciseCount }: { correctCount: number, exerciseCount: number }): string =>
  `${correctCount} / ${exerciseCount}`

/**
 * 章末テストの正答率を、四捨五入した「N%」にする。問題が 0 なら「0%」
 */
export const formatTestRate = ({ correctCount, exerciseCount }: { correctCount: number, exerciseCount: number }): string =>
  exerciseCount === 0 ? "0%" : `${Math.round((correctCount / exerciseCount) * 100)}%`

/**
 * 章末テストの前回の採点を「前回 7 / 10（日付）」の文にする。分母は前回の採点の時点の問題の数（教材の更新で今の問題の数と違うことがある）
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

/**
 * 章末テストの答えた数を「N 問中 M 問に答えています」の文にする
 */
export const describeTestAnsweredCount = ({ answeredCount, exerciseCount }: { answeredCount: number, exerciseCount: number }): string =>
  `${exerciseCount} 問中 ${answeredCount} 問に答えています`

/**
 * 章末テストを採点した後の画面に出す、ルミの動き・見出し・ひとこと・画像の代わりの文を決める。全問正解なら celebrate、合格なら cheer、不合格なら encourage。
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

/**
 * 次の章の案内の文（「次は 3 章 {題} の 3-1 から」）を作る。次の章が無ければ null
 */
export const describeNextChapterUp = (nextChapter: GrammarTestChapter | null): string | null => {
  if (nextChapter === null) return null
  /**
   * 「3-1 から」を途中で折り返さないよう、「から」の前は改行しない空白にし、「-」の前後には幅の無い WORD JOINER（U+2060）を挟む。
   * Chrome は数の間の「-」の後ろでも折り返し、狭い幅で「3- / 1 から」になるため
   */
  return `次は ${nextChapter.number} 章 ${nextChapter.title} の ${nextChapter.number}\u2060-\u20601\u00a0から`
}

/**
 * 章末テストの結果の画面のリンクを決める。学習パスのマスが埋まったらボードに戻るのを主にして、次の章（無ければ章のトップ）を補助に回し、
 * 埋まっていなければ次の章（無ければ章のトップ）を主にする。「もう一度受ける」はリンクではなく状態を戻すボタンなので入れない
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
  const chapterTopLink = { href: chapterHref, label: "章のトップへ" }
  const afterTestLink = nextChapter ?? chapterTopLink
  if (rewards.path.completed_tiles.length > 0) return { primary: { href: BOARD_HREF, label: "ボードに戻る" }, secondary: [afterTestLink] }
  return { primary: afterTestLink, secondary: nextChapter ? [chapterTopLink] : [] }
}

/**
 * 章末テストのこの採点で、最高点を更新したかを返す。初めての採点（受ける前の最高点が無い）は更新と言わない
 */
export const isNewGrammarTestBest = ({
  correctCount,
  previousBestCorrectCount,
}: {
  correctCount: number
  previousBestCorrectCount: number | null
}): boolean => previousBestCorrectCount !== null && correctCount > previousBestCorrectCount

/**
 * 章末テストの問題の中身から、教材が直ったかを見分ける指紋（問題の JSON）を作る。選択肢の並べ替えのような、キーも形式も変わらない教材の直しも見分ける
 */
export const buildGrammarTestFingerprint = (exercises: readonly GrammarPublicExercise[]): string => JSON.stringify(exercises)

/**
 * 端末に保存した章末テストの答えている途中を、続きに使えるかを返す。保存から GRAMMAR_TEST_PROGRESS_TTL_MS 以内で、保存したときの問題の指紋が今と同じときに true。
 * 教材が直った後の保存は、同じキーでも選択肢の番号や形式が今の問題とずれて、選んでいない答えで採点されうるので使わない
 */
export const isGrammarTestProgressFresh = ({
  fingerprint,
  now,
  savedAt,
  savedFingerprint,
}: {
  fingerprint: string
  now: number
  savedAt: number
  savedFingerprint: string
}): boolean => now - savedAt < GRAMMAR_TEST_PROGRESS_TTL_MS && savedFingerprint === fingerprint

export type GrammarTestResultRow = {
  exercise: GrammarPublicExercise
  item: GrammarTestResultItemResponse
  /**
   * 今の問題の中での番号（1 から）
   */
  number: number
}

/**
 * 章末テストの採点の結果を、今の問題と、その中での番号（1 から）に結びつけた行にする。今の問題に無い結果（教材が直った）は出さない
 */
export const listTestResultRows = (
  exercises: readonly GrammarPublicExercise[],
  results: readonly GrammarTestResultItemResponse[],
): GrammarTestResultRow[] =>
  results.flatMap(item => {
    const index = exercises.findIndex(exercise => exercise.key === item.exercise_key)
    const exercise = exercises[index]
    return exercise ? [{ exercise, item, number: index + 1 }] : []
  })

export const forTesting = { GRAMMAR_TEST_PROGRESS_TTL_MS }
