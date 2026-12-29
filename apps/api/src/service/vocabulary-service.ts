import {
  buildSentenceClip,
  calculateTodayNewVocabularyCount,
  calculateTodayVocabularyCounts,
  type Entitlements,
  findReachedVocabularyLimit,
  getEntitlements,
  isVocabularyCardDue,
  judgeTodayVocabularyLimits,
  normalizeVocabularyLemma,
  PLAN_LIMIT_ERROR_CODES,
  type ReachedVocabularyLimit,
  resolveAudioStatus,
  resolvePlan,
  scheduleVocabularyReview,
  type TodayVocabularyLimitStatus,
  type User,
  VOCABULARY_MAX_CARD_SECONDS,
  VOCABULARY_SESSION_SIZE,
  type VocabularyCard,
  type VocabularyGrade,
} from "@repo/domain"
import { type ApiErrorDetail, err, forbiddenError, notFoundError, ok, Result, unauthorizedError } from "@repo/errors"
import type { EventTracker } from "@repo/events"

import { buildVocabularyCard, type VocabularyCardView } from "../lib/build-vocabulary-card"
import { findUserForStudyDate } from "../lib/find-user-for-study-date"
import { buildAudioUrl } from "../lib/passage-audio"
import { calculateNextDayStart, formatDateInTimeZone } from "../lib/time-zone"
import type {
  FindVocabularyWordsQuery,
  GrammarContentRepository,
  GrammarProgressRepository,
  LearningRecordRepository,
  PassageAudioRepository,
  PassageAudioWithPassage,
  StreakRescueRepository,
  TransactionRunner,
  UserGoalRepository,
  UserRepository,
  UserSubscriptionRepository,
  VocabularyCounts,
  VocabularyRepository,
  WeeklyMissionRepository,
  WordAudioRepository,
} from "../repository"

import { type PendingActivityEvents, recordStreakRescue, recordWeeklyMission } from "./learning-activity-service"

/**
 * wordUrl は見出し語の mp3、sentence は元の問題の読み上げの音声の 1 文の区間。
 * 音声ができていない・区間が求まらない・最初の束の例文（問題の音声が無い）なら null
 */
export type VocabularyCardPronunciation = {
  sentence: { endMs: number; startMs: number; url: string } | null
  wordUrl: string | null
}

export type VocabularySessionCard = VocabularyCardView & { pronunciation: VocabularyCardPronunciation }

export type VocabularySession = { cards: VocabularySessionCard[]; remainingCount: number; today: string }

/**
 * usage は単語帳の上限と使った数と上限までの残り（limit と remaining の null は上限なし）で、キーは PLAN_LIMITS のキー
 */
export type VocabularySummary = VocabularyCounts & Pick<TodayVocabularyLimitStatus, "blockingLimits" | "newWordsResumeTomorrow"> & {
  todayNewCount: number
  todayReviewCount: number
  usage: {
    vocabularyCards: { limit: number | null; remaining: number | null; used: number }
    vocabularyDailyReviews: { limit: number | null; remaining: number | null; used: number }
  }
}

/**
 * ユーザーを ID で読んで返す。居なければ 401
 */
const findUser = async (userId: number, repo: { userRepository: UserRepository }): Promise<Result<User>> => {
  const user = await repo.userRepository.findById(userId)
  /**
   * 「今日」を求めるのにタイムゾーンが要るため、読み取りの API でもユーザーが無ければ 401 にする
   */
  if (!user) return err(unauthorizedError("User not found"))
  return ok(user)
}

/**
 * 契約と全員 Pro の期間の終わり（promoProUntil）から決めたプランの、単語帳の上限（カードの数・1 日の復習。null は上限なし）を返す
 */
const findVocabularyLimits = async (
  userId: number,
  repo: { userSubscriptionRepository: UserSubscriptionRepository },
  deps: { now: Date; promoProUntil: Date | null },
): Promise<Pick<Entitlements, "vocabularyCardLimit" | "vocabularyDailyReviewLimit">> => {
  const subscription = await repo.userSubscriptionRepository.findByUserId(userId)
  const { vocabularyCardLimit, vocabularyDailyReviewLimit } = getEntitlements(resolvePlan({ now: deps.now, promoProUntil: deps.promoProUntil, subscription }).plan)
  return { vocabularyCardLimit, vocabularyDailyReviewLimit }
}

/**
 * today（users.timezone での今日）の単語帳の件数と次に出す日に、今日出す復習と新しい単語の数（1 日の新しい単語の上限とプランの上限で切った数）と、
 * プランの上限と使った数と残り、上限で今日止めているものと、新しい単語が明日また出るかを足して返す
 */
const summarizeVocabularyToday = async (
  input: { today: string; userId: number },
  repo: { userSubscriptionRepository: UserSubscriptionRepository; vocabularyRepository: VocabularyRepository },
  deps: { now: Date; promoProUntil: Date | null },
): Promise<VocabularySummary> => {
  const [vocabularyCounts, usage, limits] = await Promise.all([
    repo.vocabularyRepository.summarize(input.userId, input.today),
    repo.vocabularyRepository.countCardsAndTodayReviews(input.userId, input.today),
    findVocabularyLimits(input.userId, { userSubscriptionRepository: repo.userSubscriptionRepository }, deps),
  ])
  const todayCounts = calculateTodayVocabularyCounts({
    dueCount: vocabularyCounts.dueCount,
    entitlements: limits,
    todayNewCount: calculateTodayNewVocabularyCount(vocabularyCounts),
    usage,
  })
  const limitStatus = judgeTodayVocabularyLimits({ counts: vocabularyCounts, entitlements: limits, usage })
  return {
    ...vocabularyCounts,
    ...todayCounts,
    blockingLimits: limitStatus.blockingLimits,
    newWordsResumeTomorrow: limitStatus.newWordsResumeTomorrow,
    usage: {
      vocabularyCards: { limit: limits.vocabularyCardLimit, remaining: limitStatus.remaining.vocabularyCards, used: usage.cardCount },
      vocabularyDailyReviews: { limit: limits.vocabularyDailyReviewLimit, remaining: limitStatus.remaining.vocabularyDailyReviews, used: usage.reviewedTodayCount },
    },
  }
}

/**
 * ユーザーの単語帳の件数（今日の復習・新しい単語・今日出す復習と新しい単語・覚えている途中・覚えた単語）と次に出す日、プランの上限と使った数と残り、
 * 上限で今日止めているもの、新しい単語が明日また出るかを、ユーザーのタイムゾーンでの今日で数えて返す。ユーザーが居なければ 401
 */
export const getVocabularySummary = async (
  userId: number,
  repo: { userRepository: UserRepository; userSubscriptionRepository: UserSubscriptionRepository; vocabularyRepository: VocabularyRepository },
  deps: { now: Date; promoProUntil: Date | null },
): Promise<Result<VocabularySummary>> => {
  const userResult = await findUser(userId, { userRepository: repo.userRepository })
  if (!userResult.ok) return userResult
  const today = formatDateInTimeZone(deps.now, userResult.value.timezone)
  return ok(await summarizeVocabularyToday(
    { today, userId },
    { userSubscriptionRepository: repo.userSubscriptionRepository, vocabularyRepository: repo.vocabularyRepository },
    deps,
  ))
}

/**
 * カードの例文の 1 文の読み上げを、元の問題の音声のマニフェストから区間（開始・終了のミリ秒）と mp3 の URL にして返す。
 * 例文・音声が無い、音声ができていない、区間が求まらなければ null
 */
const buildSentencePronunciation = (
  card: VocabularyCardView,
  audio: PassageAudioWithPassage | undefined,
  audioPublicUrlBase: string,
): VocabularyCardPronunciation["sentence"] => {
  if (!card.sentence || card.sentenceBlockIndex === null || !audio?.audio?.manifest) return null
  if (resolveAudioStatus(audio.audio, audio.passage) !== "ready") return null
  const clip = buildSentenceClip(audio.audio.manifest, {
    blockIndex: card.sentenceBlockIndex,
    endOffset: card.sentence.blockEndOffset,
    startOffset: card.sentence.blockStartOffset,
  })
  return clip ? { endMs: clip.endMs, startMs: clip.startMs, url: buildAudioUrl(audioPublicUrlBase, clip.key) } : null
}

/**
 * カードごとに、見出し語の mp3 の URL と、元の問題の読み上げの 1 文の区間を付けて返す。
 * audioPublicUrlBase が null（production で AUDIO_PUBLIC_URL_BASE が未設定）なら、音声を引かずに単語も 1 文も null にする
 */
const attachPronunciations = async (
  cards: VocabularyCardView[],
  repo: { passageAudioRepository: PassageAudioRepository; wordAudioRepository: WordAudioRepository },
  deps: { audioPublicUrlBase: string | null },
): Promise<VocabularySessionCard[]> => {
  const { audioPublicUrlBase } = deps
  if (audioPublicUrlBase === null || cards.length === 0) {
    return cards.map((card) => ({ ...card, pronunciation: { sentence: null, wordUrl: null } }))
  }
  /**
   * 見出し語の音声と元の問題の音声は、カードの数だけ引かずにまとめて 1 回ずつ引く
   */
  const [wordAudioKeys, passageAudios] = await Promise.all([
    repo.wordAudioRepository.findReadyKeysByLemmas(cards.map((card) => card.lemma)),
    repo.passageAudioRepository.findByPassageIds([...new Set(cards.flatMap((card) => (card.passage ? [card.passage.id] : [])))]),
  ])
  return cards.map((card) => {
    const wordAudioKey = wordAudioKeys.get(card.lemma)
    return {
      ...card,
      pronunciation: {
        sentence: buildSentencePronunciation(card, card.passage ? passageAudios.get(card.passage.id) : undefined, audioPublicUrlBase),
        wordUrl: wordAudioKey === undefined ? null : buildAudioUrl(audioPublicUrlBase, wordAudioKey),
      },
    }
  })
}

/**
 * 単語帳の今日の 1 回分（VOCABULARY_SESSION_SIZE 枚まで）のカードを、発音の音声を付けて返す。今日の残りの枚数も返す。
 * 今日の復習を先に入れ、余った枠を新しい単語で埋める。復習は Free の 1 日の復習の上限の残りまで、新しい単語は 1 日の上限の残りと
 * Free のカードの数の上限の残りまでしか入れず、今日の残りにも数えない。
 * 何も書き込まない。ユーザーが居なければ 401
 */
export const getVocabularySession = async (
  userId: number,
  repo: {
    passageAudioRepository: PassageAudioRepository
    userRepository: UserRepository
    userSubscriptionRepository: UserSubscriptionRepository
    vocabularyRepository: VocabularyRepository
    wordAudioRepository: WordAudioRepository
  },
  deps: { audioPublicUrlBase: string | null; now: Date; promoProUntil: Date | null },
): Promise<Result<VocabularySession>> => {
  const userResult = await findUser(userId, { userRepository: repo.userRepository })
  if (!userResult.ok) return userResult
  const today = formatDateInTimeZone(deps.now, userResult.value.timezone)

  const [fetchedDueCards, summary] = await Promise.all([
    repo.vocabularyRepository.findDueCards(userId, today, VOCABULARY_SESSION_SIZE),
    summarizeVocabularyToday(
      { today, userId },
      { userSubscriptionRepository: repo.userSubscriptionRepository, vocabularyRepository: repo.vocabularyRepository },
      { now: deps.now, promoProUntil: deps.promoProUntil },
    ),
  ])
  /**
   * 答えると上限で 403 になるカードを 1 回分に入れない
   */
  const dueCards = fetchedDueCards.slice(0, summary.todayReviewCount)
  const newCardSlotCount = Math.min(VOCABULARY_SESSION_SIZE - dueCards.length, summary.todayNewCount)
  const newEncounters = newCardSlotCount > 0 ? await repo.vocabularyRepository.findNewEncounters(userId, newCardSlotCount) : []
  /**
   * summarize は 1 回分を選ぶのと同じ候補（意味が用意できる見出し語）を数えるので、選んだ数を引けば今日の残りになる
   */
  const remainingCount = Math.max(0, summary.todayReviewCount + summary.todayNewCount - dueCards.length - newEncounters.length)

  const cards = [
    ...dueCards.map(({ card, encounter }) => buildVocabularyCard(encounter, card.stage)),
    ...newEncounters.map((encounter) => buildVocabularyCard(encounter, null)),
  ].filter((card): card is VocabularyCardView => card !== null)
  const cardsWithPronunciation = await attachPronunciations(
    cards,
    { passageAudioRepository: repo.passageAudioRepository, wordAudioRepository: repo.wordAudioRepository },
    { audioPublicUrlBase: deps.audioPublicUrlBase },
  )
  return ok({ cards: cardsWithPronunciation, remainingCount, today })
}

export type VocabularyReviewResult = Pick<VocabularyCard, "dueDate" | "lemma" | "stage">

/**
 * 単語帳のカードから、答えの結果として返す項目（見出し語・段階・次に出す日）を取り出す
 */
const convertCardToReviewResult = (card: VocabularyCard): VocabularyReviewResult => ({
  dueDate: card.dueDate,
  lemma: card.lemma,
  stage: card.stage,
})

/**
 * 単語帳の答えで当たった Free の上限の、403 の details[0] を作る。1 日の復習の上限には、数え直す時刻（resetsAt）も付ける
 */
const buildVocabularyLimitErrorDetail = (reachedLimit: ReachedVocabularyLimit, resetsAt: Date): ApiErrorDetail =>
  reachedLimit.key === "vocabularyCards"
    ? {
      code: PLAN_LIMIT_ERROR_CODES.vocabularyCards,
      message: "The vocabulary card limit for the free plan has been reached",
      meta: { limit: reachedLimit.limit },
      path: [],
    }
    : {
      code: PLAN_LIMIT_ERROR_CODES.vocabularyDailyReviews,
      message: "The daily vocabulary review limit for the free plan has been reached",
      meta: { limit: reachedLimit.limit, resets_at: resetsAt.toISOString() },
      path: [],
    }

/**
 * 単語帳のカードへの答えを保存し、カードを次の段階と次に出す日に進めて、進めた後のカードを返す。
 * 次の段階と次に出す日は users.timezone での今日から求める。保存したときは連続学習の救済と週のミッションも記録する（recordStreakRescue・recordWeeklyMission）。
 *
 * - 同じ client_review_id の答えが保存済みなら何もせず、そのカードの今の状態を返す（冪等）
 * - 今日の分ではないカード（次に出す日が今日より後・覚えた単語）への答えは保存せず、そのカードの今の状態を返す
 * - カードが無く、出題の候補にも無い（意味が用意できない）見出し語は 404
 * - Free で上限に当たる答え（覚えた単語を除くカードが上限の枚数ある日の新しい単語・今日の復習が上限の数ある日の復習）は保存せず 403 にし、plan_limit_reached を送る
 * - ユーザーが居なければ 401
 */
export const reviewVocabularyCard = async (
  input: { activeSeconds: number; clientReviewId: string; grade: VocabularyGrade; lemma: string; userId: number },
  repo: {
    grammarContentRepository: GrammarContentRepository
    grammarProgressRepository: GrammarProgressRepository
    learningRecordRepository: LearningRecordRepository
    streakRescueRepository: StreakRescueRepository
    transactionRunner: TransactionRunner
    userGoalRepository: UserGoalRepository
    userRepository: UserRepository
    userSubscriptionRepository: UserSubscriptionRepository
    vocabularyRepository: VocabularyRepository
    weeklyMissionRepository: WeeklyMissionRepository
  },
  deps: { eventTracker: EventTracker; now: Date; promoProUntil: Date | null },
): Promise<Result<VocabularyReviewResult>> => {
  const { userId } = input
  const user = await findUserForStudyDate(userId, { userRepository: repo.userRepository })
  if (!user) return err(unauthorizedError("User not found"))
  const today = formatDateInTimeZone(deps.now, user.timezone)
  const lemma = normalizeVocabularyLemma(input.lemma)
  const activeSeconds = Math.min(input.activeSeconds, VOCABULARY_MAX_CARD_SECONDS)
  const limits = await findVocabularyLimits(
    userId,
    { userSubscriptionRepository: repo.userSubscriptionRepository },
    { now: deps.now, promoProUntil: deps.promoProUntil },
  )

  /**
   * 上限に当たったときも送るイベント（plan_limit_reached）があるので、結果とは別に返し、コミットの後に送る
   */
  const reviewOutcome = await repo.transactionRunner.run(async (tx): Promise<{ events: PendingActivityEvents; result: Result<VocabularyReviewResult> }> => {
    /**
     * 同じユーザーの答えを直列にする。通信のやり直しで同じ答えが同時に届いても、後の方は先の方の行を見て何もしない。
     * 上限の数もこの中で数えるので、同時の答えで上限を超えない。ここでユーザーの有無も確かめ直す（その間に削除されたら 401。外部キー違反の 500 にしない）
     */
    const isLocked = await repo.userRepository.lockUser(userId, tx)
    if (!isLocked) return { events: [], result: err(unauthorizedError("User not found")) }

    const reviewedCard = await repo.vocabularyRepository.findReviewedCard(userId, input.clientReviewId, tx)
    if (reviewedCard) return { events: [], result: ok(convertCardToReviewResult(reviewedCard)) }

    const card = await repo.vocabularyRepository.findCardByLemma(userId, lemma, tx)
    if (!card && !(await repo.vocabularyRepository.hasEncounter(userId, lemma, tx))) {
      return { events: [], result: err(notFoundError("Word not found in the vocabulary")) }
    }
    /**
     * 今日の分ではないカードへの答えは保存しない。戻るボタンで古い 1 回分を開き直して答えた・別の端末で先に答えた、
     * のような重なった答えで段階を 2 つ進めないため
     */
    if (card && !isVocabularyCardDue(card, today)) return { events: [], result: ok(convertCardToReviewResult(card)) }

    const usage = await repo.vocabularyRepository.countCardsAndTodayReviews(userId, today, tx)
    const reachedLimit = findReachedVocabularyLimit({ entitlements: limits, isNewCard: card === null, usage })
    if (reachedLimit) {
      const detail = buildVocabularyLimitErrorDetail(reachedLimit, calculateNextDayStart(deps.now, user.timezone))
      return {
        events: [{
          name: "plan_limit_reached",
          properties: { limit: detail.code, max: reachedLimit.limit, used: reachedLimit.used },
          source: "api",
          userId,
        }],
        result: err(forbiddenError("Vocabulary limit reached", [detail])),
      }
    }

    const stageBefore = card?.stage ?? null
    const schedule = scheduleVocabularyReview(stageBefore, input.grade, today)
    const savedCard = await repo.vocabularyRepository.saveReview(
      {
        activeSeconds,
        clientReviewId: input.clientReviewId,
        dueDate: schedule.dueDate,
        grade: input.grade,
        lemma,
        reviewedAt: deps.now,
        stageAfter: schedule.stage,
        stageBefore,
        studyDate: today,
        userId,
      },
      tx,
    )
    const streakRescue = await recordStreakRescue(
      { today, tx, userId },
      {
        learningRecordRepository: repo.learningRecordRepository,
        streakRescueRepository: repo.streakRescueRepository,
        userRepository: repo.userRepository,
      },
    )
    const weeklyMission = await recordWeeklyMission(
      { activity: { clientReviewId: input.clientReviewId, kind: "vocabulary_review" }, now: deps.now, today, tx, userId },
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
    return { events: [...streakRescue.events, ...weeklyMission.events], result: ok(convertCardToReviewResult(savedCard)) }
  })
  deps.eventTracker.trackAll(reviewOutcome.events)
  return reviewOutcome.result
}

export type VocabularyWordView = VocabularyCardView & Pick<VocabularyCard, "dueDate">

export type VocabularyWordPage = { nextCursor: string | null; words: VocabularyWordView[] }

/**
 * 単語帳の単語の一覧を、区分（まだ出ていない・復習中・覚えた）で絞って見出し語の順に limit 語まで、カードと同じ中身（意味・1 文）で返す。
 * lemmaPrefix があれば、見出し語と同じ形（小文字）にそろえて、それで始まる見出し語だけにする。
 * 続きがあれば次の cursor（このページの最後の見出し語）も返す。何も書き込まない。ユーザーが居なければ 401
 */
export const getVocabularyWords = async (
  input: Pick<FindVocabularyWordsQuery, "limit" | "status"> & { cursor?: string; lemmaPrefix?: string; userId: number },
  repo: { userRepository: UserRepository; vocabularyRepository: VocabularyRepository },
): Promise<Result<VocabularyWordPage>> => {
  const userResult = await findUser(input.userId, { userRepository: repo.userRepository })
  if (!userResult.ok) return userResult

  const fetchedWords = await repo.vocabularyRepository.findWords(input.userId, {
    cursor: input.cursor ?? null,
    lemmaPrefix: input.lemmaPrefix === undefined ? null : normalizeVocabularyLemma(input.lemmaPrefix),
    limit: input.limit + 1,
    status: input.status,
  })
  const page = fetchedWords.slice(0, input.limit)
  const words = page
    .map(({ card, encounter }) => {
      const view = buildVocabularyCard(encounter, card?.stage ?? null)
      return view && { ...view, dueDate: card?.dueDate ?? null }
    })
    .filter((word): word is VocabularyWordView => word !== null)
  return ok({ nextCursor: fetchedWords.length > input.limit ? page[page.length - 1].encounter.lemma : null, words })
}
