import {
  type AnswerInput,
  gradeAnswers,
  isTrialPassageGradable,
  pickTrialPassageId,
  TRIAL_PASSAGE_DIFFICULTY,
  TRIAL_PASSAGE_TIME_ZONE,
} from "@repo/domain"
import { badRequestError, err, notFoundError, ok, Result } from "@repo/errors"
import { logger } from "@repo/logger"

import { formatDateInTimeZone } from "../lib/time-zone"
import type { AttemptContent, PassageRepository, PublishedPassageFilter } from "../repository"

import {
  type AttemptBlockView,
  buildQuestionView,
  buildSolvingContentView,
  locateEvidence,
  type ResultQuestionView,
  segmentSolvingPassage,
  type SolvingContentView,
  validateAnswers,
} from "./attempt-service"

const TRIAL_PASSAGE_FILTER: PublishedPassageFilter = { difficulties: [TRIAL_PASSAGE_DIFFICULTY], tags: [], unattemptedByUserId: null }

export type TrialPassageView = SolvingContentView

export type TrialResultQuestionView = Omit<ResultQuestionView, "isAnswerKeyChanged">

export type TrialGradingView = { correctCount: number; questionCount: number; questions: TrialResultQuestionView[] }

/**
 * 本文のセグメントのうち、用語集の語句でない単語を押せない単語にする
 */
const disableDictionaryLookups = (blocks: AttemptBlockView[]): AttemptBlockView[] =>
  /**
   * 英和辞書の API はログインが要るので、ログインしていない人には用語集の語句だけを押せるようにする
   */
  blocks.map((block) => ({
    ...block,
    segments: block.segments.map((segment) =>
      segment.canLookUp && segment.glossaryEntryId === undefined ? { ...segment, canLookUp: false } : segment,
    ),
  }))

/**
 * 公開中の Easy の問題の id を、試せる問題の候補として昇順に読む
 */
const findTrialCandidateIds = async (repo: { passageRepository: PassageRepository }): Promise<number[]> =>
  repo.passageRepository.findPublishedIds(TRIAL_PASSAGE_FILTER)

/**
 * 問題の内容を読む。問題が無い・公開中でなければ null
 */
const findPublishedContent = async (passageId: number, repo: { passageRepository: PassageRepository }): Promise<AttemptContent | null> => {
  const content = await repo.passageRepository.findAttemptContentById(passageId)
  return content?.isPublished ? content : null
}

/**
 * 今日（日本の日付）ログインせずに試せる問題を、解答中の画面と同じ形（正解を除いた設問・語義設問の対象語句を除いた用語集）で返す。
 * 本文の単語は用語集の語句だけを押せる。試せる問題が無ければ 404
 */
export const getTrialPassage = async (
  input: { now: Date },
  repo: { passageRepository: PassageRepository },
): Promise<Result<TrialPassageView>> => {
  const candidateIds = await findTrialCandidateIds(repo)
  const passageId = pickTrialPassageId(candidateIds, formatDateInTimeZone(input.now, TRIAL_PASSAGE_TIME_ZONE))
  /**
   * 候補を読んだ後に非公開に戻されたときも、試せる問題が無いとして扱う
   */
  const content = passageId === null ? null : await findPublishedContent(passageId, repo)
  if (!content) {
    logger.debug("TrialService: No trial passage", { candidateCount: candidateIds.length, passageId })
    return err(notFoundError("Trial passage not found"))
  }

  const view = buildSolvingContentView(content)
  return ok({ ...view, blocks: disableDictionaryLookups(view.blocks) })
}

/**
 * ログインせずに試した問題の回答を採点し、設問ごとの正誤・正解・解説・本文の根拠（引用と本文の中の位置。見つからなければ null）と正解の数を返す。回答は保存しない。
 * 今日か前日（日本の日付）に試せる問題でなければ 404、問題に無い設問・同じ設問への 2 つ目以降の回答があれば 400
 */
export const gradeTrialPassage = async (
  input: { answers: AnswerInput[]; now: Date; passageId: number },
  repo: { passageRepository: PassageRepository },
): Promise<Result<TrialGradingView>> => {
  const candidateIds = await findTrialCandidateIds(repo)
  const today = formatDateInTimeZone(input.now, TRIAL_PASSAGE_TIME_ZONE)
  const content = isTrialPassageGradable(candidateIds, input.passageId, today) ? await findPublishedContent(input.passageId, repo) : null
  if (!content) {
    logger.debug("TrialService: Passage is not gradable as a trial", { passageId: input.passageId })
    return err(notFoundError("Trial passage not found"))
  }

  const invalidAnswers = validateAnswers(input.answers, content.questions)
  if (invalidAnswers.length > 0) {
    logger.debug("TrialService: Invalid answers", { invalidAnswers, passageId: input.passageId })
    return err(badRequestError("Invalid answers", invalidAnswers))
  }

  const grading = gradeAnswers(content.questions, input.answers)
  const gradedByQuestionId = new Map(grading.answers.map((answer) => [answer.questionId, answer]))
  /**
   * 根拠の範囲は、getTrialPassage が返す本文（語義設問の対象語句を除いた用語集で分けたもの）のセグメントの添字にする
   */
  const { segmentsByBlock } = segmentSolvingPassage(content)
  return ok({
    correctCount: grading.correctCount,
    questionCount: content.questions.length,
    questions: content.questions.map((question) => ({
      ...buildQuestionView(question),
      correctChoiceIndex: question.correctChoiceIndex,
      evidence: locateEvidence(question, content.passage.blocks, segmentsByBlock),
      explanationJa: question.explanationJa,
      isCorrect: gradedByQuestionId.get(question.id)?.isCorrect ?? false,
      selectedChoiceIndex: gradedByQuestionId.get(question.id)?.selectedChoiceIndex ?? null,
    })),
  })
}
