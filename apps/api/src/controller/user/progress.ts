import { Response } from "express"

import { type GetUserProgressResponse, getUserProgressResponseSchema } from "@repo/api-schema"
import type { ReadingMastery } from "@repo/domain"

import { parseResponse } from "../../lib/parse-schema"
import { sendError } from "../../lib/send-error"
import { AuthRequest } from "../../middleware/auth"
import {
  GrammarContentRepository,
  GrammarProgressRepository,
  LearningRecordRepository,
  UserGoalRepository,
  UserRepository,
  UserSubscriptionRepository,
  VocabularyRepository,
} from "../../repository"
import * as service from "../../service"
import type { LearningProgress } from "../../service/learning-progress-service"

/**
 * 読解の解いた問題の数と正答率を、レスポンスの形（snake_case）にする
 */
const convertReadingMasteryToResponse = (reading: ReadingMastery) => ({
  accuracy_percent: reading.accuracyPercent,
  correct_count: reading.correctCount,
  passage_count: reading.passageCount,
  question_count: reading.questionCount,
})

/**
 * 進捗の XP の推移・4 機能の到達度・学習パスの見通しを、レスポンスの形（snake_case）にする
 */
const convertLearningProgressToResponse = (progress: LearningProgress): GetUserProgressResponse => ({
  forecast: progress.forecast === null
    ? null
    : {
      daily_minutes: progress.forecast.dailyMinutes,
      locked_unit_count: progress.forecast.lockedUnitCount,
      target_date: progress.forecast.targetDate,
      target_unit_number: progress.forecast.targetUnitNumber,
      units: progress.forecast.units.map((unit) => ({ completion_date: unit.completionDate, title: unit.title, unit_number: unit.unitNumber })),
    },
  mastery: {
    grammar: {
      chapter_count: progress.mastery.grammar.chapterCount,
      completed_chapter_count: progress.mastery.grammar.completedChapterCount,
    },
    path: {
      completed_unit_count: progress.mastery.path.completedUnitCount,
      current_unit_number: progress.mastery.path.currentUnitNumber,
      has_started: progress.mastery.path.hasStarted,
      unit_states: progress.mastery.path.unitStates,
    },
    reading: {
      ...convertReadingMasteryToResponse(progress.mastery.reading),
      by_difficulty: progress.mastery.reading.byDifficulty.map((row) => ({ ...convertReadingMasteryToResponse(row), difficulty: row.difficulty })),
    },
    vocabulary: { mastered_count: progress.mastery.vocabulary.masteredCount },
  },
  today: progress.today,
  xp_weeks: progress.xpWeeks.map((week) => ({ end: week.end, start: week.start, xp: week.xp })),
})

export class UserProgressController {
  constructor(
    private _repo: {
      grammarContentRepository: GrammarContentRepository
      grammarProgressRepository: GrammarProgressRepository
      learningRecordRepository: LearningRecordRepository
      userGoalRepository: UserGoalRepository
      userRepository: UserRepository
      userSubscriptionRepository: UserSubscriptionRepository
      vocabularyRepository: VocabularyRepository
    },
    private _deps: { promoProUntil: Date | null },
  ) {}

  /**
   * 自分の直近 12 週の XP・4 機能の到達度・学習パスの見通しを返す。「今日」と週はユーザーのタイムゾーンで決める
   */
  public async execute(req: AuthRequest, res: Response) {
    const result = await service.learningProgress.getLearningProgress(
      req.userId!,
      this._repo,
      { now: new Date(), promoProUntil: this._deps.promoProUntil },
    )

    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    const response = parseResponse(getUserProgressResponseSchema, convertLearningProgressToResponse(result.value))
    return res.status(200).json(response)
  }
}
