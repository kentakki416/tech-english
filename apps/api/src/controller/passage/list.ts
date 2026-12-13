import { Response } from "express"

import { getPassageListQueryStringSchema, getPassageListResponseSchema, type PassageListItemResponse } from "@repo/api-schema"

import { parseRequest, parseResponse } from "../../lib/parse-schema"
import { sendError } from "../../lib/send-error"
import { AuthRequest } from "../../middleware/auth"
import { PassageRepository, ReadingAttemptRepository } from "../../repository"
import * as service from "../../service"
import type { PassageListItem } from "../../service/passage-service"

/**
 * 問題の一覧の 1 件（題名・難易度・語数・ソース）を、自分の挑戦の状況（挑戦の数・最高の正解数・挑戦中の挑戦）と合わせて API のレスポンスの形にする
 */
const convertPassageListItemToResponse = (item: PassageListItem): PassageListItemResponse => ({
  id: item.passage.id,
  difficulty: item.passage.difficulty,
  my_status: {
    attempt_count: item.myStatus.attemptCount,
    best_correct_count: item.myStatus.bestCorrectCount,
    in_progress_attempt_id: item.myStatus.inProgressAttemptId,
  },
  question_count: item.questionCount,
  source: {
    kind: item.source.kind,
    name: item.source.name,
    tags: item.source.tags,
  },
  time_limit_seconds: item.passage.timeLimitSeconds,
  title: item.passage.title,
  word_count: item.passage.wordCount,
})

export class PassageListController {
  constructor(
    private _passageRepository: PassageRepository,
    private _readingAttemptRepository: ReadingAttemptRepository,
  ) {}

  /**
   * 公開中の問題の一覧を、難易度・タグ・未挑戦だけで絞り込み、並べ替えて cursor で区切って返す。絞り込んだ全体の件数と、公開中の問題に付いているタグも返す
   */
  public async execute(req: AuthRequest, res: Response) {
    const query = parseRequest(getPassageListQueryStringSchema, req.query)

    const result = await service.passage.getPassageList(
      {
        cursor: query.cursor,
        filter: { difficulties: query.difficulty, tags: query.tag },
        limit: query.limit,
        now: new Date(),
        sort: query.sort,
        unattemptedOnly: query.unattempted_only,
        userId: req.userId!,
      },
      { passageRepository: this._passageRepository, readingAttemptRepository: this._readingAttemptRepository },
    )

    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    const response = parseResponse(getPassageListResponseSchema, {
      next_cursor: result.value.nextCursor,
      passages: result.value.items.map(convertPassageListItemToResponse),
      tags: result.value.tags,
      total_count: result.value.totalCount,
    })
    return res.status(200).json(response)
  }
}
