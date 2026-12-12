import { calculateTodayNewVocabularyCount, isVocabularyCardDue, normalizeVocabularyLemma, scheduleVocabularyReview, type User, VOCABULARY_MAX_CARD_SECONDS, VOCABULARY_SESSION_SIZE, type VocabularyCard, type VocabularyGrade, buildSentenceClip, resolveAudioStatus } from "@repo/domain"
import { err, notFoundError, ok, Result, unauthorizedError } from "@repo/errors"
import type { EventTracker } from "@repo/events"

import { buildVocabularyCard, type VocabularyCardView } from "../lib/build-vocabulary-card"
import { findUserForStudyDate } from "../lib/find-user-for-study-date"
import { buildAudioUrl } from "../lib/passage-audio"
import { formatDateInTimeZone } from "../lib/time-zone"
import type {
  FindVocabularyWordsQuery,
  LearningRecordRepository,
  PassageAudioRepository,
  PassageAudioWithPassage,
  StreakRescueRepository,
  TransactionRunner,
  UserRepository,
  VocabularyCounts,
  VocabularyRepository,
  WordAudioRepository,
} from "../repository"

import { type PendingActivityEvents, recordStreakRescue } from "./learning-activity-service"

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

export type VocabularySummary = VocabularyCounts & { todayNewCount: number }

type VocabularyReadRepo = { userRepository: UserRepository; vocabularyRepository: VocabularyRepository }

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
 * ユーザーの単語帳の件数（今日の復習・新しい単語・今日出す新しい単語・覚えている途中・覚えた単語）と次に出す日を、ユーザーのタイムゾーンでの今日で数えて返す。
 * ユーザーが居なければ 401
 */
export const getVocabularySummary = async (
  userId: number,
  repo: VocabularyReadRepo,
  deps: { now: Date },
): Promise<Result<VocabularySummary>> => {
  const userResult = await findUser(userId, repo)
  if (!userResult.ok) return userResult
  const today = formatDateInTimeZone(deps.now, userResult.value.timezone)
  const vocabularyCounts = await repo.vocabularyRepository.summarize(userId, today)
  return ok({ ...vocabularyCounts, todayNewCount: calculateTodayNewVocabularyCount(vocabularyCounts) })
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
  audioPublicUrlBase: string | null,
): Promise<VocabularySessionCard[]> => {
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
 * 今日の復習を先に入れ、余った枠を新しい単語で埋める。新しい単語は 1 日の上限の残りまでしか入れず、今日の残りにも数えない。
 * 何も書き込まない。ユーザーが居なければ 401
 */
export const getVocabularySession = async (
  userId: number,
  repo: VocabularyReadRepo & { passageAudioRepository: PassageAudioRepository; wordAudioRepository: WordAudioRepository },
  deps: { audioPublicUrlBase: string | null; now: Date },
): Promise<Result<VocabularySession>> => {
  const userResult = await findUser(userId, repo)
  if (!userResult.ok) return userResult
  const today = formatDateInTimeZone(deps.now, userResult.value.timezone)

  const [dueCards, vocabularyCounts] = await Promise.all([
    repo.vocabularyRepository.findDueCards(userId, today, VOCABULARY_SESSION_SIZE),
    repo.vocabularyRepository.summarize(userId, today),
  ])
  const todayNewCount = calculateTodayNewVocabularyCount(vocabularyCounts)
  const newCardSlotCount = Math.min(VOCABULARY_SESSION_SIZE - dueCards.length, todayNewCount)
  const newEncounters = newCardSlotCount > 0 ? await repo.vocabularyRepository.findNewEncounters(userId, newCardSlotCount) : []
  /**
   * summarize は 1 回分を選ぶのと同じ候補（意味が用意できる見出し語）を数えるので、選んだ数を引けば今日の残りになる
   */
  const remainingCount = Math.max(0, vocabularyCounts.dueCount + todayNewCount - dueCards.length - newEncounters.length)

  const cards = [
    ...dueCards.map(({ card, encounter }) => buildVocabularyCard(encounter, card.stage)),
    ...newEncounters.map((encounter) => buildVocabularyCard(encounter, null)),
  ].filter((card): card is VocabularyCardView => card !== null)
  return ok({ cards: await attachPronunciations(cards, repo, deps.audioPublicUrlBase), remainingCount, today })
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
 * 単語帳のカードへの答えを保存し、カードを次の段階と次に出す日に進めて、進めた後のカードを返す。
 * 次の段階と次に出す日は users.timezone での今日から求める。保存したときは連続学習の救済も記録する（recordStreakRescue）。
 *
 * - 同じ client_review_id の答えが保存済みなら何もせず、そのカードの今の状態を返す（冪等）
 * - 今日の分ではないカード（次に出す日が今日より後・覚えた単語）への答えは保存せず、そのカードの今の状態を返す
 * - カードが無く、出題の候補にも無い（意味が用意できない）見出し語は 404
 * - ユーザーが居なければ 401
 */
export const reviewVocabularyCard = async (
  userId: number,
  input: { activeSeconds: number; clientReviewId: string; grade: VocabularyGrade; lemma: string },
  repo: {
    learningRecordRepository: LearningRecordRepository
    streakRescueRepository: StreakRescueRepository
    transactionRunner: TransactionRunner
    userRepository: UserRepository
    vocabularyRepository: VocabularyRepository
  },
  deps: { eventTracker: EventTracker; now: Date },
): Promise<Result<VocabularyReviewResult>> => {
  const user = await findUserForStudyDate(userId, repo)
  if (!user) return err(unauthorizedError("User not found"))
  const today = formatDateInTimeZone(deps.now, user.timezone)
  const lemma = normalizeVocabularyLemma(input.lemma)
  const activeSeconds = Math.min(input.activeSeconds, VOCABULARY_MAX_CARD_SECONDS)

  const reviewOutcome = await repo.transactionRunner.run(async (tx): Promise<Result<{ card: VocabularyReviewResult; events: PendingActivityEvents }>> => {
    /**
     * 同じユーザーの答えを直列にする。通信のやり直しで同じ答えが同時に届いても、後の方は先の方の行を見て何もしない。
     * ここでユーザーの有無も確かめ直す（その間に削除されたら 401。外部キー違反の 500 にしない）
     */
    const isLocked = await repo.userRepository.lockUser(userId, tx)
    if (!isLocked) return err(unauthorizedError("User not found"))

    const reviewedCard = await repo.vocabularyRepository.findReviewedCard(userId, input.clientReviewId, tx)
    if (reviewedCard) return ok({ card: convertCardToReviewResult(reviewedCard), events: [] })

    const card = await repo.vocabularyRepository.findCardByLemma(userId, lemma, tx)
    if (!card && !(await repo.vocabularyRepository.hasEncounter(userId, lemma, tx))) {
      return err(notFoundError("Word not found in the vocabulary"))
    }
    /**
     * 今日の分ではないカードへの答えは保存しない。戻るボタンで古い 1 回分を開き直して答えた・別の端末で先に答えた、
     * のような重なった答えで段階を 2 つ進めないため
     */
    if (card && !isVocabularyCardDue(card, today)) return ok({ card: convertCardToReviewResult(card), events: [] })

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
    const streakRescue = await recordStreakRescue(repo, { today, tx, userId })
    return ok({ card: convertCardToReviewResult(savedCard), events: streakRescue.events })
  })
  if (!reviewOutcome.ok) return reviewOutcome
  deps.eventTracker.trackAll(reviewOutcome.value.events)
  return ok(reviewOutcome.value.card)
}

export type VocabularyWordView = VocabularyCardView & Pick<VocabularyCard, "dueDate">

export type VocabularyWordPage = { nextCursor: string | null; words: VocabularyWordView[] }

/**
 * 単語帳の単語の一覧を、区分（まだ出ていない・復習中・覚えた）で絞って見出し語の順に limit 語まで、カードと同じ中身（意味・1 文）で返す。
 * lemmaPrefix があれば、見出し語と同じ形（小文字）にそろえて、それで始まる見出し語だけにする。
 * 続きがあれば次の cursor（このページの最後の見出し語）も返す。何も書き込まない。ユーザーが居なければ 401
 */
export const getVocabularyWords = async (
  userId: number,
  query: Pick<FindVocabularyWordsQuery, "limit" | "status"> & { cursor?: string; lemmaPrefix?: string },
  repo: VocabularyReadRepo,
): Promise<Result<VocabularyWordPage>> => {
  const userResult = await findUser(userId, repo)
  if (!userResult.ok) return userResult

  const fetchedWords = await repo.vocabularyRepository.findWords(userId, {
    cursor: query.cursor ?? null,
    lemmaPrefix: query.lemmaPrefix === undefined ? null : normalizeVocabularyLemma(query.lemmaPrefix),
    limit: query.limit + 1,
    status: query.status,
  })
  const page = fetchedWords.slice(0, query.limit)
  const words = page
    .map(({ card, encounter }) => {
      const view = buildVocabularyCard(encounter, card?.stage ?? null)
      return view && { ...view, dueDate: card?.dueDate ?? null }
    })
    .filter((word): word is VocabularyWordView => word !== null)
  return ok({ nextCursor: fetchedWords.length > query.limit ? page[page.length - 1].encounter.lemma : null, words })
}
