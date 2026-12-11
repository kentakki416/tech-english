import { Response } from "express"

import { submitAttemptPathParamSchema, submitAttemptRequestSchema, submitAttemptResponseSchema } from "@repo/api-schema"
import type { EventTracker } from "@repo/events"

import { parseRequest, parseResponse } from "../../lib/parse-schema"
import { sendError } from "../../lib/send-error"
import { AuthRequest } from "../../middleware/auth"
import {
  LearningRecordRepository,
  PassageRepository,
  ReadingAttemptRepository,
  StreakRescueRepository,
  TransactionRunner,
  UserRepository,
} from "../../repository"
import * as service from "../../service"

import { convertSubmittedAttemptToResponse } from "./mapper"

export class AttemptSubmitController {
  constructor(
    private _learningRecordRepository: LearningRecordRepository,
    private _passageRepository: PassageRepository,
    private _readingAttemptRepository: ReadingAttemptRepository,
    private _streakRescueRepository: StreakRescueRepository,
    private _transactionRunner: TransactionRunner,
    private _userRepository: UserRepository,
    private _eventTracker: EventTracker,
  ) {}

  /**
   * 挑戦の回答を提出して採点し、挑戦・回答・調べた単語を保存する。採点の結果を、その提出で得た報酬（XP・連続日数）と合わせて返す
   */
  public async execute(req: AuthRequest, res: Response) {
    const { id } = parseRequest(submitAttemptPathParamSchema, req.params)
    const body = parseRequest(submitAttemptRequestSchema, req.body)
    const now = new Date()

    const submission = await service.attempt.submitAttempt(
      {
        activeSeconds: body.active_seconds,
        answers: body.answers.map((answer) => ({
          questionId: answer.question_id,
          selectedChoiceIndex: answer.selected_choice_index,
        })),
        attemptId: id,
        listenedBlockCount: body.listened_block_count,
        now,
        translatedBlockCount: body.translated_block_count,
        translatedQuestionCount: body.translated_question_count,
        userId: req.userId!,
        wordLookups: body.word_lookups.map((lookup) => ({
          glossaryEntryId: lookup.glossary_entry_id,
          lemma: lookup.lemma,
          source: lookup.source,
          surface: lookup.surface,
        })),
      },
      {
        learningRecordRepository: this._learningRecordRepository,
        passageRepository: this._passageRepository,
        readingAttemptRepository: this._readingAttemptRepository,
        streakRescueRepository: this._streakRescueRepository,
        transactionRunner: this._transactionRunner,
        userRepository: this._userRepository,
      },
      { eventTracker: this._eventTracker },
    )

    if (!submission.ok) {
      return sendError(req, res, submission.error)
    }

    const rewards = await service.learningActivity.getLearningActivityRewards(
      req.userId!,
      { attemptId: submission.value.id, kind: "reading_submission" },
      {
        learningRecordRepository: this._learningRecordRepository,
        streakRescueRepository: this._streakRescueRepository,
        userRepository: this._userRepository,
      },
      { now },
    )
    if (!rewards.ok) {
      return sendError(req, res, rewards.error)
    }

    const response = parseResponse(submitAttemptResponseSchema, convertSubmittedAttemptToResponse(submission.value, rewards.value))
    return res.status(200).json(response)
  }
}
