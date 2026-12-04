import { Response } from "express"

import { submitAttemptPathParamSchema, submitAttemptRequestSchema, submitAttemptResponseSchema } from "@repo/api-schema"

import { parseRequest, parseResponse } from "../../lib/parse-schema"
import { sendError } from "../../lib/send-error"
import { AuthRequest } from "../../middleware/auth"
import {
  LearningPathRepository,
  LearningRecordRepository,
  PassageRepository,
  ReadingAttemptRepository,
  TransactionRunner,
  UserRepository,
  VocabularyRepository,
} from "../../repository"
import * as service from "../../service"

import { convertSubmittedAttemptToResponse } from "./mapper"

export class AttemptSubmitController {
  constructor(
    private _learningPathRepository: LearningPathRepository,
    private _learningRecordRepository: LearningRecordRepository,
    private _passageRepository: PassageRepository,
    private _readingAttemptRepository: ReadingAttemptRepository,
    private _transactionRunner: TransactionRunner,
    private _userRepository: UserRepository,
    private _vocabularyRepository: VocabularyRepository,
  ) {}

  public async execute(req: AuthRequest, res: Response) {
    const { id } = parseRequest(submitAttemptPathParamSchema, req.params)
    const body = parseRequest(submitAttemptRequestSchema, req.body)
    const now = new Date()

    const result = await service.attempt.submitAttempt(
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
        learningPathRepository: this._learningPathRepository,
        passageRepository: this._passageRepository,
        readingAttemptRepository: this._readingAttemptRepository,
        transactionRunner: this._transactionRunner,
        userRepository: this._userRepository,
        vocabularyRepository: this._vocabularyRepository,
      },
    )

    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    const rewards = await service.learningActivity.getLearningActivityRewards(
      req.userId!,
      { attemptId: result.value.id, kind: "reading_submission" },
      {
        learningPathRepository: this._learningPathRepository,
        learningRecordRepository: this._learningRecordRepository,
        userRepository: this._userRepository,
      },
      { now },
    )
    if (!rewards.ok) {
      return sendError(req, res, rewards.error)
    }

    const response = parseResponse(submitAttemptResponseSchema, convertSubmittedAttemptToResponse(result.value, rewards.value))
    return res.status(200).json(response)
  }
}
