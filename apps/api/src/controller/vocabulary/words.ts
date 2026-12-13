import { Response } from "express"

import { getVocabularyWordsQueryStringSchema, getVocabularyWordsResponseSchema, type VocabularyWordResponse } from "@repo/api-schema"

import { parseRequest, parseResponse } from "../../lib/parse-schema"
import { sendError } from "../../lib/send-error"
import { AuthRequest } from "../../middleware/auth"
import { UserRepository, VocabularyRepository } from "../../repository"
import * as service from "../../service"
import type { VocabularyWordView } from "../../service/vocabulary-service"

/**
 * 単語の一覧の 1 語を API のレスポンスの形にする（1 文を切り出したブロックの index は出さない）
 */
const convertVocabularyWordToResponse = (word: VocabularyWordView): VocabularyWordResponse => ({
  citation: word.citation,
  due_date: word.dueDate,
  lemma: word.lemma,
  meaning_ja: word.meaningJa,
  meaning_source: word.meaningSource,
  note_ja: word.noteJa,
  part_of_speech: word.partOfSpeech,
  passage: word.passage,
  sentence: word.sentence === null
    ? null
    : { highlight_end: word.sentence.highlightEnd, highlight_start: word.sentence.highlightStart, text: word.sentence.text },
  short_meaning_ja: word.shortMeaningJa,
  stage: word.stage,
  surface: word.surface,
})

export class VocabularyWordsController {
  constructor(
    private _userRepository: UserRepository,
    private _vocabularyRepository: VocabularyRepository,
  ) {}

  /**
   * 自分の単語（まだ出ていない・復習中・覚えた のどれか 1 つの区分。q があればその文字で始まる見出し語だけ）を、意味と出会った 1 文と合わせて見出し語の順に cursor で区切って返す
   */
  public async execute(req: AuthRequest, res: Response) {
    const query = parseRequest(getVocabularyWordsQueryStringSchema, req.query)

    const result = await service.vocabulary.getVocabularyWords(
      req.userId!,
      { cursor: query.cursor, lemmaPrefix: query.q, limit: query.limit, status: query.status },
      { userRepository: this._userRepository, vocabularyRepository: this._vocabularyRepository },
    )
    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    const response = parseResponse(getVocabularyWordsResponseSchema, {
      next_cursor: result.value.nextCursor,
      words: result.value.words.map(convertVocabularyWordToResponse),
    })
    return res.status(200).json(response)
  }
}
