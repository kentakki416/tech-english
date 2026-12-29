import {
  type AnswerInput,
  type AttemptAnswer,
  type AttemptWordLookup,
  calculateAliveSince,
  calculateExpiresAt,
  calculateRemainingDailyNewPassages,
  calculateWordsPerMinute,
  clampElapsedSeconds,
  convertToUserAudioStatus,
  type GlossaryEntry,
  gradeAnswers,
  hasAnswerKeyChanged,
  isAttemptExpired,
  isDailyNewPassageLimitReached,
  isOvertime,
  numberParagraphs,
  type Passage,
  type PassageAudioPart,
  type PassageBlock,
  type PassageDifficulty,
  PLAN_LIMIT_ERROR_CODES,
  type Question,
  type ReadingAttempt,
  resolveAudioStatus,
  shortenWordLookupMeaning,
  type SubmittedReadingAttempt,
} from "@repo/domain"
import {
  type ApiErrorDetail,
  badRequestError,
  conflictError,
  err,
  forbiddenError,
  notFoundError,
  ok,
  Result,
  unauthorizedError,
} from "@repo/errors"
import type { EventTracker } from "@repo/events"
import { logger } from "@repo/logger"

import { buildAttribution, type PassageAttribution } from "../lib/build-attribution"
import { findUserForStudyDate } from "../lib/find-user-for-study-date"
import { buildAudioUrl } from "../lib/passage-audio"
import { findEvidenceSegmentRange, type PassageSegment, segmentPassage, type SegmentWithRange } from "../lib/segment-passage"
import { calculateNextDayStart, formatDateInTimeZone } from "../lib/time-zone"
import type {
  AttemptContent,
  GrammarContentRepository,
  GrammarProgressRepository,
  LearningRecordRepository,
  PassageAudioRepository,
  PassageRepository,
  ReadingAttemptRepository,
  ReadOptions,
  StreakRescueRepository,
  TransactionRunner,
  UserGoalRepository,
  UserRepository,
  UserSubscriptionRepository,
  WeeklyMissionRepository,
  WordLookupWithMeaning,
} from "../repository"

import { recordStreakRescue, recordWeeklyMission } from "./learning-activity-service"
import { findDailyNewPassageUsage } from "./plan-service"

const PRIMARY_READ: ReadOptions = { fromPrimary: true }

/**
 * 調べた 1 回ごとに 1 件。glossaryEntryId は source が glossary のときだけ持つ
 */
export type WordLookupInput = Pick<AttemptWordLookup, "glossaryEntryId" | "lemma" | "source" | "surface">

export type AttemptPassageView = Pick<Passage, "id" | "title" | "wordCount"> & { difficulty: PassageDifficulty; isPublished: boolean }

/**
 * paragraphNumber は heading と code が null、segments は code のブロックが空
 */
export type AttemptBlockView = Pick<PassageBlock, "text" | "type"> & {
  lang: string | null
  paragraphNumber: number | null
  segments: PassageSegment[]
  translationJa: string | null
}

/**
 * 位置はセグメントの glossaryEntryId で示すので持たない
 */
export type AttemptGlossaryEntryView = Pick<GlossaryEntry, "id" | "lemma" | "meaningJa" | "noteJa" | "partOfSpeech" | "surface">

/**
 * 解答中の設問。正解・解説・根拠を持たない
 */
export type AttemptQuestionView = Pick<Question, "id" | "choices" | "choicesJa" | "orderIndex" | "prompt" | "promptJa" | "type">

/**
 * 用語集とセグメントから語義設問の対象語句を除く
 */
export type InProgressAttemptView = Pick<ReadingAttempt, "id" | "startedAt" | "timeLimitSeconds"> & {
  attribution: PassageAttribution
  blocks: AttemptBlockView[]
  expiresAt: Date
  glossary: AttemptGlossaryEntryView[]
  passage: AttemptPassageView
  questions: AttemptQuestionView[]
  serverNow: Date
  status: "in_progress"
}

/**
 * blockIndex のブロックのセグメントの [segmentStart, segmentEnd)
 */
export type EvidenceView = { blockIndex: number; quote: string; segmentEnd: number; segmentStart: number }

/**
 * 正解・解説・選択肢はいまの設問、selectedChoiceIndex と isCorrect は提出時に保存した値
 */
export type ResultQuestionView = AttemptQuestionView &
  Pick<Question, "correctChoiceIndex" | "explanationJa"> & {
    /**
     * 引用が本文に見つからなければ null
     */
    evidence: EvidenceView | null
    /**
     * 提出後に正解が直されて、保存した正誤といまの正解での正誤が食い違うか
     */
    isAnswerKeyChanged: boolean
    isCorrect: boolean
    /**
     * null は未回答
     */
    selectedChoiceIndex: number | null
  }

export type ResultWordLookupView = Pick<WordLookupWithMeaning, "lemma" | "meaningJa" | "source" | "surface"> & {
  shortMeaningJa: string | null
}

/**
 * 本文・用語集は語義設問の対象語句も含む
 */
export type SubmittedAttemptView = Pick<
  SubmittedReadingAttempt,
  | "id"
  | "correctCount"
  | "elapsedSeconds"
  | "isOvertime"
  | "listenedBlockCount"
  | "questionCount"
  | "startedAt"
  | "status"
  | "studyDate"
  | "submittedAt"
  | "timeLimitSeconds"
  | "translatedBlockCount"
  | "translatedQuestionCount"
  | "wordLookupCount"
> & {
  attribution: PassageAttribution
  blocks: AttemptBlockView[]
  glossary: AttemptGlossaryEntryView[]
  passage: AttemptPassageView
  questions: ResultQuestionView[]
  /**
   * (source, 用語集の ID か見出し語) で重複を除き、最初に調べた順
   */
  wordLookups: ResultWordLookupView[]
  /**
   * elapsedSeconds が 0 なら null
   */
  wordsPerMinute: number | null
}

export type ExpiredAttemptView = Pick<ReadingAttempt, "id" | "startedAt"> & { passage: AttemptPassageView; status: "expired" }

export type AttemptView = ExpiredAttemptView | InProgressAttemptView | SubmittedAttemptView

/**
 * url は AUDIO_PUBLIC_URL_BASE とキーから組み立てる
 */
export type AttemptAudioPartView = Pick<PassageAudioPart, "durationMs" | "words"> & { url: string }

export type AttemptAudioView =
  | { status: "failed" | "pending" }
  | { blocks: { blockIndex: number; parts: AttemptAudioPartView[] }[]; status: "ready" }

/**
 * 挑戦の画面に出す問題の項目（タイトル・語数・難易度・公開中か）を作る。問題に難易度が無ければ throw する
 */
const buildPassageView = ({ isPublished, passage }: AttemptContent): AttemptPassageView => {
  /**
   * 挑戦がある問題は一度公開されているので難易度を必ず持つ（公開の条件。非公開に戻しても消えない）
   */
  if (passage.difficulty === null) throw new Error(`Passage with an attempt has no difficulty: id=${passage.id}`)
  return { id: passage.id, difficulty: passage.difficulty, isPublished, title: passage.title, wordCount: passage.wordCount }
}

/**
 * 本文のセグメントから位置を除き、レスポンスに出す項目（種類・文字列・辞書を引けるか・用語集の ID）だけにする。
 * 辞書を引けるかと用語集の ID は、値があるときだけ持たせる
 */
const stripSegmentRange = ({ canLookUp, glossaryEntryId, kind, text }: SegmentWithRange): PassageSegment => ({
  ...(canLookUp === undefined ? {} : { canLookUp }),
  ...(glossaryEntryId === undefined ? {} : { glossaryEntryId }),
  kind,
  text,
})

/**
 * 本文のブロックを、段落番号・セグメント・和訳を付けた画面用のブロックにする。code のブロックの和訳は null
 */
const buildBlockViews = (blocks: PassageBlock[], segmentsByBlock: SegmentWithRange[][]): AttemptBlockView[] => {
  const paragraphNumbers = numberParagraphs(blocks)
  return blocks.map((block, index) => ({
    lang: block.lang ?? null,
    paragraphNumber: paragraphNumbers[index] ?? null,
    segments: (segmentsByBlock[index] ?? []).map(stripSegmentRange),
    text: block.text,
    translationJa: block.type === "code" ? null : block.translationJa ?? null,
    type: block.type,
  }))
}

/**
 * 用語集の項目を、画面に出す項目（見出し語・表記・意味・補足・品詞）だけにする
 */
const buildGlossaryViews = (glossary: GlossaryEntry[]): AttemptGlossaryEntryView[] =>
  glossary.map((entry) => ({
    id: entry.id,
    lemma: entry.lemma,
    meaningJa: entry.meaningJa,
    noteJa: entry.noteJa,
    partOfSpeech: entry.partOfSpeech,
    surface: entry.surface,
  }))

/**
 * 解答中に見せる設問の項目（問い・選択肢とその和訳・種類・順番）を作る。正解・解説・根拠は含めない
 */
export const buildQuestionView = (question: Question): AttemptQuestionView => ({
  id: question.id,
  choices: question.choices,
  choicesJa: question.choicesJa,
  orderIndex: question.orderIndex,
  prompt: question.prompt,
  promptJa: question.promptJa,
  type: question.type,
})

export type SolvingContentView = Pick<InProgressAttemptView, "attribution" | "blocks" | "glossary" | "passage" | "questions">

/**
 * 解答中の画面に出す用語集（語義設問の対象語句と、それと表記が同じ別の項目を外したもの）と、その用語集で本文を分けたブロックごとのセグメントを返す。
 * 対象の語句はどの出現も普通の単語になる（押すと辞書を引く）
 */
export const segmentSolvingPassage = (content: AttemptContent): { glossary: GlossaryEntry[]; segmentsByBlock: SegmentWithRange[][] } => {
  /**
   * 対象の語句を持つのは vocabulary の設問だけ
   */
  const hiddenGlossaryEntryIds = new Set(
    content.questions.flatMap((question) => (question.targetGlossaryEntryId === null ? [] : [question.targetGlossaryEntryId])),
  )
  /**
   * 対象の項目と表記が同じ別の項目も外す（残すと、その項目のほかの出現として対象語句の位置にも意味が出るため）
   */
  const hiddenSurfaces = new Set(content.glossary.filter((entry) => hiddenGlossaryEntryIds.has(entry.id)).map((entry) => entry.surface))
  const glossary = content.glossary.filter((entry) => !hiddenSurfaces.has(entry.surface))
  return { glossary, segmentsByBlock: segmentPassage(content.passage.blocks, glossary) }
}

/**
 * 解答中の画面に出す問題の内容（出典・本文・用語集・問題の概要・正解を除いた設問）を作る。用語集は語義設問の対象語句を除いたもの（segmentSolvingPassage）
 */
export const buildSolvingContentView = (content: AttemptContent): SolvingContentView => {
  const { glossary, segmentsByBlock } = segmentSolvingPassage(content)

  return {
    attribution: buildAttribution(content.source, content.passage),
    blocks: buildBlockViews(content.passage.blocks, segmentsByBlock),
    glossary: buildGlossaryViews(glossary),
    passage: buildPassageView(content),
    questions: content.questions.map(buildQuestionView),
  }
}

/**
 * 挑戦中の解答画面に返す内容（本文・用語集・設問・期限）を作る
 */
const buildInProgressView = (attempt: ReadingAttempt, content: AttemptContent, now: Date): InProgressAttemptView => ({
  id: attempt.id,
  ...buildSolvingContentView(content),
  expiresAt: calculateExpiresAt(attempt.startedAt),
  serverNow: now,
  startedAt: attempt.startedAt,
  status: "in_progress",
  timeLimitSeconds: attempt.timeLimitSeconds,
})

/**
 * 設問の根拠の引用が、本文のどのブロックのどのセグメントの範囲にあるかを求める。ブロックが無い・code のブロック・引用が見つからなければ null
 */
export const locateEvidence = (question: Question, blocks: PassageBlock[], segmentsByBlock: SegmentWithRange[][]): EvidenceView | null => {
  const block = blocks[question.evidenceBlockIndex]
  const segments = segmentsByBlock[question.evidenceBlockIndex]
  if (!block || !segments) return null
  const range = findEvidenceSegmentRange(block.text, segments, question.evidenceQuote)
  if (!range) return null
  return { blockIndex: question.evidenceBlockIndex, quote: question.evidenceQuote, segmentEnd: range.end, segmentStart: range.start }
}

/**
 * 調べた単語を、用語集の項目（ID）か、辞書の見出し語ごとに重複を除き、最初に調べた順（lookups は id の昇順）で返す。
 * 用語集の項目が消された（ID が null になった）ものは見出し語で重複を除く
 */
const dedupeWordLookups = (lookups: WordLookupWithMeaning[]): ResultWordLookupView[] => {
  const seenKeys = new Set<string>()
  return lookups.flatMap((lookup) => {
    const key = lookup.source === "glossary" && lookup.glossaryEntryId !== null
      ? `glossary-id:${lookup.glossaryEntryId}`
      : `${lookup.source}-lemma:${lookup.lemma}`
    if (seenKeys.has(key)) return []
    seenKeys.add(key)
    return [{
      lemma: lookup.lemma,
      meaningJa: lookup.meaningJa,
      shortMeaningJa: shortenWordLookupMeaning(lookup),
      source: lookup.source,
      surface: lookup.surface,
    }]
  })
}

/**
 * 提出済みの挑戦の結果画面に返す内容（本文・用語集・設問ごとの正誤と根拠・調べた単語・読む速さ）を作る。
 * 採点結果が無い・回答の無い設問があれば throw する
 */
const buildSubmittedView = (
  attempt: ReadingAttempt,
  content: AttemptContent,
  answers: AttemptAnswer[],
  lookups: WordLookupWithMeaning[],
): SubmittedAttemptView => {
  const { correctCount, elapsedSeconds, isOvertime, questionCount, studyDate, submittedAt } = attempt
  /**
   * submitted の行は採点結果と時間を必ず持つ（reading_attempts_submitted_columns_check）
   */
  if (
    correctCount === null ||
    elapsedSeconds === null ||
    isOvertime === null ||
    questionCount === null ||
    studyDate === null ||
    submittedAt === null
  ) {
    throw new Error(`Submitted attempt has no result: id=${attempt.id}`)
  }
  const { blocks } = content.passage
  const segmentsByBlock = segmentPassage(blocks, content.glossary)
  const answerByQuestionId = new Map(answers.map((answer) => [answer.questionId, answer]))

  return {
    id: attempt.id,
    attribution: buildAttribution(content.source, content.passage),
    blocks: buildBlockViews(blocks, segmentsByBlock),
    correctCount,
    elapsedSeconds,
    glossary: buildGlossaryViews(content.glossary),
    isOvertime,
    listenedBlockCount: attempt.listenedBlockCount,
    passage: buildPassageView(content),
    questionCount,
    questions: content.questions.map((question) => {
      const answer = answerByQuestionId.get(question.id)
      /**
       * 一度挑戦された問題は設問の数が変わらないので、どの設問にも回答がある
       */
      if (!answer) throw new Error(`Answer of submitted attempt not found: attemptId=${attempt.id}, questionId=${question.id}`)
      return {
        ...buildQuestionView(question),
        correctChoiceIndex: question.correctChoiceIndex,
        evidence: locateEvidence(question, blocks, segmentsByBlock),
        explanationJa: question.explanationJa,
        isAnswerKeyChanged: hasAnswerKeyChanged(answer, question.correctChoiceIndex),
        isCorrect: answer.isCorrect,
        selectedChoiceIndex: answer.selectedChoiceIndex,
      }
    }),
    startedAt: attempt.startedAt,
    status: "submitted",
    studyDate,
    submittedAt,
    timeLimitSeconds: attempt.timeLimitSeconds,
    translatedBlockCount: attempt.translatedBlockCount,
    translatedQuestionCount: attempt.translatedQuestionCount,
    wordLookupCount: attempt.wordLookupCount,
    wordLookups: dedupeWordLookups(lookups),
    wordsPerMinute: calculateWordsPerMinute(content.passage.wordCount, elapsedSeconds),
  }
}

/**
 * 挑戦の回答と調べた単語を読み、提出済みの挑戦の結果画面に返す内容を作る
 */
const loadSubmittedView = async (
  input: { attempt: ReadingAttempt; content: AttemptContent },
  repo: { readingAttemptRepository: ReadingAttemptRepository },
  options?: ReadOptions,
): Promise<SubmittedAttemptView> => {
  const [answers, lookups] = await Promise.all([
    repo.readingAttemptRepository.findAnswersByAttemptId(input.attempt.id, options),
    repo.readingAttemptRepository.findWordLookupsWithMeaning(input.attempt.id, options),
  ])
  return buildSubmittedView(input.attempt, input.content, answers, lookups)
}

/**
 * 期限切れの挑戦に返す内容（挑戦の ID・開始日時・問題）を作る
 */
const buildExpiredView = (attempt: ReadingAttempt, content: AttemptContent): ExpiredAttemptView => ({
  id: attempt.id,
  passage: buildPassageView(content),
  startedAt: attempt.startedAt,
  status: "expired",
})

export type InProgressAttemptListView = {
  attempts: { id: number; expiresAt: Date; passage: { id: number; title: string }; questionCount: number; startedAt: Date }[]
  serverNow: Date
}

/**
 * ユーザーの期限内の挑戦中を、先に期限が切れる順に、期限・問題のタイトル・設問の数を付けて返す
 */
export const listInProgressAttempts = async (
  input: { now: Date; userId: number },
  repo: { readingAttemptRepository: ReadingAttemptRepository },
): Promise<Result<InProgressAttemptListView>> => {
  /**
   * 期限内かは started_at で判定するので、期限の過ぎた行を expired に書き換えなくても結果は変わらない。読むだけにする
   */
  const attempts = await repo.readingAttemptRepository.findAliveInProgressByUser(input.userId, calculateAliveSince(input.now))
  return ok({
    attempts: attempts.map((attempt) => ({
      id: attempt.id,
      expiresAt: calculateExpiresAt(attempt.startedAt),
      passage: { id: attempt.passageId, title: attempt.passageTitle },
      questionCount: attempt.questionCount,
      startedAt: attempt.startedAt,
    })),
    serverNow: input.now,
  })
}

/**
 * そのユーザーの期限切れの挑戦中を expired にしてから、期限内の挑戦中があればそれを返し（isCreated: false）、
 * 無ければ新しく作る（isCreated: true）。新しく始められるのは公開中の問題だけで、非公開に戻された問題でも挑戦中なら再開できる。
 * Free で今日の新しい問題が上限に達していれば、前に挑戦したことの無い問題は始めさせず、plan_limit_reached を送る。
 * ユーザーが居なければ 401、問題が無い・新しく作るときに公開中でなければ 404、上限に当たれば 403（details[0].code が daily_new_passage_limit）
 */
export const startAttempt = async (
  input: { now: Date; passageId: number; userId: number },
  repo: {
    passageRepository: PassageRepository
    readingAttemptRepository: ReadingAttemptRepository
    userRepository: UserRepository
    userSubscriptionRepository: UserSubscriptionRepository
  },
  deps: { eventTracker: EventTracker; promoProUntil: Date | null },
): Promise<Result<{ isCreated: boolean; view: InProgressAttemptView }>> => {
  /**
   * 1 日の上限を数える今日もユーザーのタイムゾーンで決めるので、学習の記録の日付と同じく primary から読む
   */
  const user = await findUserForStudyDate(input.userId, { userRepository: repo.userRepository })
  /**
   * 削除済みユーザーの access token が残っている場合（access token は JWT なので最長 15 分は失効させられない）
   */
  if (!user) {
    logger.debug("AttemptService: User not found", { userId: input.userId })
    return err(unauthorizedError("User not found"))
  }

  const aliveSince = calculateAliveSince(input.now)
  await repo.readingAttemptRepository.expireStale(input.userId, aliveSince)

  const content = await repo.passageRepository.findAttemptContentById(input.passageId)
  if (!content) {
    logger.debug("AttemptService: Passage not found", { passageId: input.passageId })
    return err(notFoundError("Passage not found"))
  }

  /**
   * 作るかどうかの前提の確認なので primary から読む（作った直後の挑戦中を read replica の遅れで見失って 2 つ目を作ろうとしないため）
   */
  const existing = await repo.readingAttemptRepository.findAliveInProgress(input.userId, input.passageId, aliveSince, PRIMARY_READ)
  if (existing) return ok({ isCreated: false, view: buildInProgressView(existing, content, input.now) })

  const { passage } = content
  if (!content.isPublished) {
    logger.debug("AttemptService: Passage is not published", { passageId: input.passageId, status: passage.status })
    return err(notFoundError("Passage not found"))
  }
  /**
   * 公開中の問題は制限時間を必ず持つ（公開の条件）
   */
  if (passage.timeLimitSeconds === null) throw new Error(`Published passage has no time limit: id=${passage.id}`)

  /**
   * 挑戦は、作るかどうかの前提の確認なので primary から読む（直前に始めた問題を read replica の遅れで数え漏らさないため）
   */
  const usage = await findDailyNewPassageUsage(
    { now: input.now, passageId: input.passageId, user },
    { readingAttemptRepository: repo.readingAttemptRepository, userSubscriptionRepository: repo.userSubscriptionRepository },
    { promoProUntil: deps.promoProUntil },
    PRIMARY_READ,
  )
  if (isDailyNewPassageLimitReached(usage)) {
    const code = PLAN_LIMIT_ERROR_CODES.dailyNewPassages
    deps.eventTracker.track({
      name: "plan_limit_reached",
      properties: { limit: code, max: usage.limit, used: usage.usedCount },
      source: "api",
      userId: input.userId,
    })
    return err(forbiddenError("Daily new passage limit reached", [{
      code,
      message: "The daily limit of new passages for the free plan has been reached",
      meta: {
        limit: usage.limit,
        remaining: calculateRemainingDailyNewPassages(usage),
        resets_at: calculateNextDayStart(input.now, user.timezone).toISOString(),
      },
      path: [],
    }]))
  }

  const createdAttempt = await repo.readingAttemptRepository.createInProgress({
    passageId: input.passageId,
    startedAt: input.now,
    timeLimitSeconds: passage.timeLimitSeconds,
    userId: input.userId,
  })
  /**
   * 同時に開始されて部分 unique index に当たったときは、先に作られた方を返す。
   * 作られたばかりの行は read replica にまだ届いていないことがあるので primary から読む
   */
  const attempt = createdAttempt ?? await repo.readingAttemptRepository.findAliveInProgress(
    input.userId,
    input.passageId,
    aliveSince,
    PRIMARY_READ,
  )
  if (!attempt) throw new Error(`In-progress attempt disappeared after conflict: passageId=${input.passageId}, userId=${input.userId}`)
  if (createdAttempt) logger.info("AttemptService: Attempt started", { attemptId: createdAttempt.id, passageId: input.passageId, userId: input.userId })
  return ok({ isCreated: createdAttempt !== null, view: buildInProgressView(attempt, content, input.now) })
}

/**
 * ユーザーの挑戦を、状態に合わせて挑戦中・提出済みの結果・期限切れの内容にして返す。先にそのユーザーの期限の過ぎた挑戦中を expired にする。
 * 他人の挑戦・存在しない ID は 404（存在を明かさない）
 */
export const getAttempt = async (
  input: { attemptId: number; now: Date; userId: number },
  repo: { passageRepository: PassageRepository; readingAttemptRepository: ReadingAttemptRepository },
): Promise<Result<AttemptView>> => {
  await repo.readingAttemptRepository.expireStale(input.userId, calculateAliveSince(input.now))

  /**
   * 先に expireStale で書き込むので書き込み API と同じく primary から読む（開始・提出の直後の挑戦を read replica の遅れで見失わないため）
   */
  const attempt = await repo.readingAttemptRepository.findByIdForUser(input.attemptId, input.userId, PRIMARY_READ)
  if (!attempt) {
    logger.debug("AttemptService: Attempt not found", { attemptId: input.attemptId, userId: input.userId })
    return err(notFoundError("Attempt not found"))
  }

  /**
   * reading_attempts の外部キーが restrict なので、挑戦があれば問題もある
   */
  const content = await repo.passageRepository.findAttemptContentById(attempt.passageId)
  if (!content) throw new Error(`Passage of attempt not found: attemptId=${attempt.id}, passageId=${attempt.passageId}`)

  if (attempt.status === "submitted") {
    /**
     * 挑戦を primary から読んだので、回答・調べた単語も primary から読む（提出の直後は read replica にまだ届いていないことがある）
     */
    return ok(await loadSubmittedView({ attempt, content }, { readingAttemptRepository: repo.readingAttemptRepository }, PRIMARY_READ))
  }
  /**
   * expireStale と同じ now で判定するので in_progress のまま読めるのは期限内のはずだが、念のため開始時刻でも期限を判定する
   */
  if (attempt.status === "expired" || isAttemptExpired(attempt.startedAt, input.now)) {
    return ok(buildExpiredView(attempt, content))
  }
  return ok(buildInProgressView(attempt, content, input.now))
}

/**
 * 送られた回答を問題の設問と照らし、問題に無い設問への回答と、同じ設問への 2 つ目以降の回答を、回答の位置（path）付きのエラーにして返す。空なら正しい
 */
export const validateAnswers = (answers: AnswerInput[], questions: Question[]): ApiErrorDetail[] => {
  const questionIds = new Set(questions.map((question) => question.id))
  const answeredIds = new Set<number>()
  return answers.flatMap((answer, index): ApiErrorDetail[] => {
    const path = ["answers", index, "question_id"]
    if (!questionIds.has(answer.questionId)) {
      return [{ code: "unknown_question", message: "This question is not in the passage", path }]
    }
    if (answeredIds.has(answer.questionId)) {
      return [{ code: "duplicate_question", message: "This question is answered more than once", path }]
    }
    answeredIds.add(answer.questionId)
    return []
  })
}

/**
 * 調べた単語を保存する形にそろえる。辞書の単語は見出し語を小文字にし、用語集の単語は見出し語を用語集の項目の lemma にする。
 * 問題の用語集に無い項目を指す単語は除き、warn のログを残す
 */
const resolveWordLookups = (lookups: WordLookupInput[], glossary: GlossaryEntry[], attemptId: number): WordLookupInput[] => {
  const glossaryById = new Map(glossary.map((entry) => [entry.id, entry]))
  const droppedGlossaryEntryIds: (number | null)[] = []
  const resolved = lookups.flatMap((lookup): WordLookupInput[] => {
    if (lookup.source === "dictionary") return [{ ...lookup, glossaryEntryId: null, lemma: lookup.lemma.toLowerCase() }]
    const entry = lookup.glossaryEntryId === null ? undefined : glossaryById.get(lookup.glossaryEntryId)
    if (!entry) {
      droppedGlossaryEntryIds.push(lookup.glossaryEntryId)
      return []
    }
    return [{ ...lookup, lemma: entry.lemma }]
  })
  if (droppedGlossaryEntryIds.length > 0) {
    logger.warn("AttemptService: Word lookups with unknown glossary entries are dropped", { attemptId, droppedGlossaryEntryIds })
  }
  return resolved
}

/**
 * 挑戦を提出し、結果画面に返す内容を返す。採点は提出時点の設問で行い、かかった時間を壁時計で切り詰め、study_date をユーザーのタイムゾーンで決めて、
 * 挑戦・回答（全設問）・調べた単語の保存と連続学習日数の救済・週のミッションを 1 トランザクションで行い、コミットの後にイベントを送る。提出済みなら保存済みの結果を返す。
 * 週のミッションの文法の課題で鍵のかかる章は、契約と全員 Pro の期間の終わり（promoProUntil。無ければ null）から決めたプランで決める
 */
export const submitAttempt = async (
  input: {
    activeSeconds: number
    answers: AnswerInput[]
    attemptId: number
    listenedBlockCount: number
    now: Date
    translatedBlockCount: number
    translatedQuestionCount: number
    userId: number
    wordLookups: WordLookupInput[]
  },
  repo: {
    grammarContentRepository: GrammarContentRepository
    grammarProgressRepository: GrammarProgressRepository
    learningRecordRepository: LearningRecordRepository
    passageRepository: PassageRepository
    readingAttemptRepository: ReadingAttemptRepository
    streakRescueRepository: StreakRescueRepository
    transactionRunner: TransactionRunner
    userGoalRepository: UserGoalRepository
    userRepository: UserRepository
    userSubscriptionRepository: UserSubscriptionRepository
    weeklyMissionRepository: WeeklyMissionRepository
  },
  deps: { eventTracker: EventTracker; promoProUntil: Date | null },
): Promise<Result<SubmittedAttemptView>> => {
  /**
   * 削除済みユーザーの access token が残っている場合
   */
  const user = await findUserForStudyDate(input.userId, { userRepository: repo.userRepository })
  if (!user) {
    logger.debug("AttemptService: User not found", { userId: input.userId })
    return err(unauthorizedError("User not found"))
  }

  /**
   * 書き込み API なので挑戦は primary から読む（作った直後・提出した直後の挑戦を read replica の遅れで見失わないため）
   */
  const attempt = await repo.readingAttemptRepository.findByIdForUser(input.attemptId, input.userId, PRIMARY_READ)
  if (!attempt) {
    logger.debug("AttemptService: Attempt not found", { attemptId: input.attemptId, userId: input.userId })
    return err(notFoundError("Attempt not found"))
  }

  /**
   * reading_attempts の外部キーが restrict なので、挑戦があれば問題もある
   */
  const content = await repo.passageRepository.findAttemptContentById(attempt.passageId)
  if (!content) throw new Error(`Passage of attempt not found: attemptId=${attempt.id}, passageId=${attempt.passageId}`)

  /**
   * すでに提出済みなら入力を無視して保存済みの結果を返す（通信の再送で二重に記録しない）
   */
  if (attempt.status === "submitted") {
    logger.debug("AttemptService: Attempt is already submitted", { attemptId: attempt.id })
    return ok(await loadSubmittedView({ attempt, content }, { readingAttemptRepository: repo.readingAttemptRepository }, PRIMARY_READ))
  }
  if (attempt.status === "expired") {
    logger.debug("AttemptService: Attempt is expired", { attemptId: attempt.id })
    return err(conflictError("Attempt has expired"))
  }
  if (isAttemptExpired(attempt.startedAt, input.now)) {
    await repo.readingAttemptRepository.expireStale(input.userId, calculateAliveSince(input.now))
    logger.debug("AttemptService: Attempt is expired on submit", { attemptId: attempt.id, startedAt: attempt.startedAt })
    return err(conflictError("Attempt has expired"))
  }

  const invalidAnswers = validateAnswers(input.answers, content.questions)
  if (invalidAnswers.length > 0) {
    logger.debug("AttemptService: Invalid answers", { attemptId: attempt.id, invalidAnswers })
    return err(badRequestError("Invalid answers", invalidAnswers))
  }

  const gradingResult = gradeAnswers(content.questions, input.answers)
  const elapsedSeconds = clampElapsedSeconds(input.activeSeconds, attempt.startedAt, input.now)
  /**
   * 和訳と読み上げはどちらも code 以外のブロックにだけあるので、その数で上限をかける（超えても 400 にせず、提出を失敗させない）
   */
  const nonCodeBlockCount = content.passage.blocks.filter((block) => block.type !== "code").length
  const wordLookups = resolveWordLookups(input.wordLookups, content.glossary, attempt.id)

  const studyDate = formatDateInTimeZone(input.now, user.timezone)
  const submitResult = await repo.transactionRunner.run(async (tx) => {
    /**
     * 挑戦の行より先に users の行を取る。アカウントの削除は users の行を取ってから cascade で挑戦の行を待つので、逆の順に取るとデッドロックになる。
     * 取れなければ（削除された）何も書かず、下で読み直して 404 にする
     */
    const isLocked = await repo.userRepository.lockUser(input.userId, tx)
    if (!isLocked) return null
    const marked = await repo.readingAttemptRepository.markSubmitted(
      {
        attemptId: attempt.id,
        correctCount: gradingResult.correctCount,
        elapsedSeconds,
        /**
         * 開始時点の制限時間で判定する
         */
        isOvertime: isOvertime(elapsedSeconds, attempt.timeLimitSeconds),
        listenedBlockCount: Math.min(input.listenedBlockCount, nonCodeBlockCount),
        questionCount: content.questions.length,
        studyDate,
        submittedAt: input.now,
        translatedBlockCount: Math.min(input.translatedBlockCount, nonCodeBlockCount),
        translatedQuestionCount: Math.min(input.translatedQuestionCount, content.questions.length),
        wordLookupCount: wordLookups.length,
      },
      tx,
    )
    /**
     * 同時に提出された（または期限切れにされた）ので何も挿入しない
     */
    if (!marked) return null
    await repo.readingAttemptRepository.insertAnswers(
      gradingResult.answers.map((answer) => ({
        attemptId: attempt.id,
        isCorrect: answer.isCorrect,
        questionId: answer.questionId,
        selectedChoiceIndex: answer.selectedChoiceIndex,
      })),
      tx,
    )
    await repo.readingAttemptRepository.insertWordLookups(
      wordLookups.map((lookup) => ({
        attemptId: attempt.id,
        glossaryEntryId: lookup.glossaryEntryId,
        lemma: lookup.lemma,
        passageId: attempt.passageId,
        source: lookup.source,
        surface: lookup.surface,
        userId: input.userId,
      })),
      tx,
    )
    const rescue = await recordStreakRescue(
      { today: studyDate, tx, userId: input.userId },
      {
        learningRecordRepository: repo.learningRecordRepository,
        streakRescueRepository: repo.streakRescueRepository,
        userRepository: repo.userRepository,
      },
    )
    const weeklyMission = await recordWeeklyMission(
      { activity: { attemptId: attempt.id, kind: "reading_submission" }, now: input.now, today: studyDate, tx, userId: input.userId },
      {
        grammarContentRepository: repo.grammarContentRepository,
        grammarProgressRepository: repo.grammarProgressRepository,
        learningRecordRepository: repo.learningRecordRepository,
        streakRescueRepository: repo.streakRescueRepository,
        userGoalRepository: repo.userGoalRepository,
        userRepository: repo.userRepository,
        userSubscriptionRepository: repo.userSubscriptionRepository,
        weeklyMissionRepository: repo.weeklyMissionRepository,
      },
      { promoProUntil: deps.promoProUntil },
    )
    return { events: [...rescue.events, ...weeklyMission.events], marked }
  })

  if (!submitResult) {
    const latestAttempt = await repo.readingAttemptRepository.findByIdForUser(attempt.id, input.userId, PRIMARY_READ)
    if (latestAttempt?.status === "submitted") {
      logger.debug("AttemptService: Attempt was submitted concurrently", { attemptId: attempt.id })
      return ok(await loadSubmittedView(
        { attempt: latestAttempt, content },
        { readingAttemptRepository: repo.readingAttemptRepository },
        PRIMARY_READ,
      ))
    }
    /**
     * 提出の間に期限切れにされた（アカウントごと削除されたなら 404）
     */
    logger.debug("AttemptService: Attempt could not be submitted", { attemptId: attempt.id, status: latestAttempt?.status })
    return latestAttempt ? err(conflictError("Attempt has expired")) : err(notFoundError("Attempt not found"))
  }

  deps.eventTracker.trackAll(submitResult.events)
  logger.info("AttemptService: Attempt submitted", {
    attemptId: submitResult.marked.id,
    correctCount: submitResult.marked.correctCount,
    elapsedSeconds: submitResult.marked.elapsedSeconds,
    userId: input.userId,
  })
  return ok(await loadSubmittedView(
    { attempt: submitResult.marked, content },
    { readingAttemptRepository: repo.readingAttemptRepository },
    PRIMARY_READ,
  ))
}

/**
 * 挑戦の問題の読み上げの音声の状態と、作成済み（ready）ならブロックごとの音声の URL・長さ・単語の時刻を返す。
 * 他人の挑戦・存在しない ID は 404 で、挑戦の状態は問わない。audioPublicUrlBase が null（production で AUDIO_PUBLIC_URL_BASE が未設定）なら、音声があっても pending にする
 */
export const getAttemptAudio = async (
  input: { attemptId: number; userId: number },
  repo: { passageAudioRepository: PassageAudioRepository; readingAttemptRepository: ReadingAttemptRepository },
  deps: { audioPublicUrlBase: string | null },
): Promise<Result<AttemptAudioView>> => {
  const attempt = await repo.readingAttemptRepository.findByIdForUser(input.attemptId, input.userId)
  if (!attempt) {
    logger.debug("AttemptService: Attempt not found", { attemptId: input.attemptId, userId: input.userId })
    return err(notFoundError("Attempt not found"))
  }

  /**
   * reading_attempts の外部キーが restrict なので、挑戦があれば問題もある。それでも無ければ、取得 API なので 404 にする
   */
  const passageAudio = await repo.passageAudioRepository.findByPassageId(attempt.passageId)
  if (!passageAudio) {
    logger.warn("AttemptService: Passage of attempt not found", { attemptId: attempt.id, passageId: attempt.passageId })
    return err(notFoundError("Passage not found"))
  }

  const status = convertToUserAudioStatus(resolveAudioStatus(passageAudio.audio, passageAudio.passage))
  if (status !== "ready") return ok({ status })
  if (deps.audioPublicUrlBase === null) {
    logger.debug("AttemptService: Audio URL base is not configured", { passageId: attempt.passageId })
    return ok({ status: "pending" })
  }
  /**
   * resolveAudioStatus はマニフェストがあるときだけ ready を返す
   */
  const manifest = passageAudio.audio?.manifest
  if (!manifest) throw new Error(`Ready passage audio has no manifest: passageId=${attempt.passageId}`)

  const baseUrl = deps.audioPublicUrlBase
  return ok({
    blocks: manifest.blocks.map((block) => ({
      blockIndex: block.blockIndex,
      parts: block.parts.map((part) => ({ durationMs: part.durationMs, url: buildAudioUrl(baseUrl, part.key), words: part.words })),
    })),
    status: "ready",
  })
}
