import { Response } from "express"

import { getVocabularySessionResponseSchema } from "@repo/api-schema"

import { parseResponse } from "../../lib/parse-schema"
import { sendError } from "../../lib/send-error"
import { AuthRequest } from "../../middleware/auth"
import { PassageAudioRepository, UserRepository, UserSubscriptionRepository, VocabularyRepository, WordAudioRepository } from "../../repository"
import * as service from "../../service"

export class VocabularySessionController {
  constructor(
    private _userRepository: UserRepository,
    private _vocabularyRepository: VocabularyRepository,
    private _passageAudioRepository: PassageAudioRepository,
    private _wordAudioRepository: WordAudioRepository,
    private _userSubscriptionRepository: UserSubscriptionRepository,
    private _audioPublicUrlBase: string | null,
    private _promoProUntil: Date | null,
  ) {}

  /**
   * 今日復習する単語のカード（意味・本文か最初の束の例文・発音の音声）を、今日の復習を先に、余った枠を新しい単語で埋めて、上限の残りまで返す。残りの枚数も返す。DB には書かない
   */
  public async execute(req: AuthRequest, res: Response) {
    const result = await service.vocabulary.getVocabularySession(
      req.userId!,
      {
        passageAudioRepository: this._passageAudioRepository,
        userRepository: this._userRepository,
        userSubscriptionRepository: this._userSubscriptionRepository,
        vocabularyRepository: this._vocabularyRepository,
        wordAudioRepository: this._wordAudioRepository,
      },
      { audioPublicUrlBase: this._audioPublicUrlBase, now: new Date(), promoProUntil: this._promoProUntil },
    )
    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    const response = parseResponse(getVocabularySessionResponseSchema, {
      cards: result.value.cards.map((card) => ({
        citation: card.citation,
        lemma: card.lemma,
        meaning_ja: card.meaningJa,
        meaning_source: card.meaningSource,
        note_ja: card.noteJa,
        part_of_speech: card.partOfSpeech,
        passage: card.passage,
        pronunciation: {
          sentence: card.pronunciation.sentence === null
            ? null
            : { end_ms: card.pronunciation.sentence.endMs, start_ms: card.pronunciation.sentence.startMs, url: card.pronunciation.sentence.url },
          word_url: card.pronunciation.wordUrl,
        },
        sentence: card.sentence === null
          ? null
          : { highlight_end: card.sentence.highlightEnd, highlight_start: card.sentence.highlightStart, text: card.sentence.text },
        short_meaning_ja: card.shortMeaningJa,
        stage: card.stage,
        surface: card.surface,
      })),
      remaining_count: result.value.remainingCount,
      today: result.value.today,
    })
    return res.status(200).json(response)
  }
}
