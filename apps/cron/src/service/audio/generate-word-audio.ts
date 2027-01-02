import { describeError } from "@repo/errors"
import { logger } from "@repo/logger"
import { determineWordPronunciation } from "@repo/starter-vocabulary"
import type { Storage } from "@repo/storage"

import type { TtsClient } from "../../client/polly"
import { MAX_AUDIO_ATTEMPTS, STALE_CLAIM_MINUTES } from "../../const/audio"
import {
  buildWordAudioKey,
  buildWordSpeechText,
  calculateWordTextHash,
  getBillingMonthStart,
  isFatalAudioGenerationError,
  type WordSpeechText,
} from "../../lib/audio"
import type {
  AudioSynthesisUsageRepository,
  ClaimedWordAudio,
  StarterVocabularyRepository,
  WordAudioClaimOutcome,
  WordAudioClaimResult,
  WordAudioRepository,
} from "../../repository"

const MILLIS_PER_MINUTE = 60 * 1000

export type GenerateWordAudioInput = {
  maxWordsPerRun: number
  /**
   * 今月（UTC の暦月）に Polly で課金してよい文字数（AUDIO_MONTHLY_CHARACTER_LIMIT。読み上げと合算）
   */
  monthlyCharacterLimit: number
  /**
   * word_audios.voice_id と text_hash に入れ、音声合成にも渡す voice（buildAudioVoiceId の値）
   */
  voiceId: string
}

export type GenerateWordAudioResult = {
  /**
   * 失敗が上限に達した語の数
   */
  failedCount: number
  isMonthlyLimitReached: boolean
  /**
   * 確保が 30 分を過ぎて別の実行に取り直されていた語の数（結果を捨てた）
   */
  lostClaimCount: number
  readyCount: number
  /**
   * 失敗したが上限に達していないので次の実行に回した語の数
   */
  retryLaterCount: number
}

/**
 * 1 語分の発音の mp3 を、音声合成に渡す文（speech）から作って保存し、mp3 のキーと課金文字数を ready の outcome で返す。
 * 課金された文字数は失敗した語の分も記録する。設定の誤り（isFatalAudioGenerationError）は throw し、それ以外の失敗は failed の outcome にする
 */
const generateOneWordAudio = async (
  claim: ClaimedWordAudio,
  speech: WordSpeechText,
  voiceId: string,
  repo: { audioSynthesisUsageRepository: AudioSynthesisUsageRepository },
  deps: { audioStorage: Storage; now: () => Date; ttsClient: TtsClient },
): Promise<WordAudioClaimOutcome> => {
  const textHash = calculateWordTextHash({ speechText: speech.text, voiceId })
  const audioKey = buildWordAudioKey(textHash)
  /**
   * 課金された文字数を、この語の分として audio_synthesis_usages に 1 行記録する
   */
  const recordBilledCharacters = async (characters: number): Promise<void> => {
    // CHECK 制約（characters > 0）に合わせ、課金の無い応答は記録しない
    if (characters <= 0) return
    await repo.audioSynthesisUsageRepository.record({ characters, now: deps.now(), target: { wordAudioId: claim.id } })
  }
  try {
    const synthesized = await deps.ttsClient.synthesizeAudio({ recordBilledCharacters, text: speech.text, textType: speech.textType, voiceId })
    await deps.audioStorage.save(audioKey, synthesized.audio)
    return { audioKey, billedCharacters: synthesized.billedCharacters, kind: "ready", textHash, voiceId }
  } catch (error) {
    if (isFatalAudioGenerationError(error)) throw error
    return { error: describeError(error), kind: "failed", maxAttempts: MAX_AUDIO_ATTEMPTS }
  }
}

/**
 * 作り直して（voice の変更、pending に戻した行）ready にしたら、前の mp3 を消す（キーが同じなら消さない）。保存先の設定の誤りは throw して止め、
 * それ以外の失敗は warn を出すだけにする
 */
const deletePreviousWordAudio = async (
  claim: ClaimedWordAudio,
  outcome: WordAudioClaimOutcome,
  claimResult: WordAudioClaimResult,
  deps: { audioStorage: Storage },
): Promise<void> => {
  // lost_claim は何も消さない（取り直した実行が同じキーを使う）
  if (outcome.kind !== "ready" || claimResult !== "ready") return
  if (claim.previousAudioKey === null || claim.previousAudioKey === outcome.audioKey) return
  try {
    await deps.audioStorage.delete(claim.previousAudioKey)
  } catch (error) {
    if (isFatalAudioGenerationError(error)) {
      logger.error("failed to delete a word audio file because of a storage configuration error", error, { key: claim.previousAudioKey })
      throw error
    }
    // 消せなかった mp3 は次に voice を変えるまで残るだけで、実害は無い
    logger.warn("failed to delete a word audio file", { error: describeError(error), key: claim.previousAudioKey })
  }
}

/**
 * 単語帳に出うる見出し語の発音の mp3 を、確保した語ごとにトランザクションの外で作って結果を書き、件数を返す。
 * 読み方は見出し語と最初の束の品詞・表記から決める。1 語の失敗では止めず、設定の誤りでは throw し、
 * 月の上限を超えるときは残りの確保を外して止める
 */
export const generateWordAudio = async (
  input: GenerateWordAudioInput,
  repo: {
    audioSynthesisUsageRepository: AudioSynthesisUsageRepository
    starterVocabularyRepository: Pick<StarterVocabularyRepository, "findPronunciationSources">
    wordAudioRepository: WordAudioRepository
  },
  deps: { audioStorage: Storage; now: () => Date; ttsClient: TtsClient },
): Promise<GenerateWordAudioResult> => {
  const runResult: GenerateWordAudioResult = {
    failedCount: 0,
    isMonthlyLimitReached: false,
    lostClaimCount: 0,
    readyCount: 0,
    retryLaterCount: 0,
  }

  const now = deps.now()
  const staleBefore = new Date(now.getTime() - STALE_CLAIM_MINUTES * MILLIS_PER_MINUTE)
  const releasedCount = await repo.wordAudioRepository.releaseStaleGenerating(staleBefore)
  if (releasedCount > 0) logger.warn("stale generating word audios were released", { releasedCount })

  const claims = await repo.wordAudioRepository.claimTargets({
    limit: input.maxWordsPerRun,
    maxAttempts: MAX_AUDIO_ATTEMPTS,
    now,
    staleBefore,
    voiceId: input.voiceId,
  })
  logger.info("word audio targets claimed", { count: claims.length })
  const pronunciationSources = await repo.starterVocabularyRepository.findPronunciationSources(claims.map((claim) => claim.lemma))
  const pronunciationSourceByLemma = new Map(pronunciationSources.map((source) => [source.lemma, source]))

  for (const [index, claim] of claims.entries()) {
    const pronunciation = determineWordPronunciation({ lemma: claim.lemma, starterEntry: pronunciationSourceByLemma.get(claim.lemma) })
    const speech = buildWordSpeechText(claim.lemma, pronunciation)
    const usedCharacters = await repo.audioSynthesisUsageRepository.sumCharactersSinceFromPrimary(getBillingMonthStart(deps.now()))
    // Polly は文字数で課金するので、渡す文の文字数を見込みにする（SSML のタグは課金されないので、SSML の語は実際より多く見込む）
    if (usedCharacters + speech.text.length > input.monthlyCharacterLimit) {
      logger.error(
        "generate-word-audio stopped because the monthly Polly character limit would be exceeded (raise AUDIO_MONTHLY_CHARACTER_LIMIT to continue)",
        undefined,
        { lemma: claim.lemma, monthlyCharacterLimit: input.monthlyCharacterLimit, usedCharacters },
      )
      for (const remainingClaim of claims.slice(index)) await repo.wordAudioRepository.releaseClaim(remainingClaim)
      runResult.isMonthlyLimitReached = true
      break
    }

    let outcome: WordAudioClaimOutcome
    try {
      outcome = await generateOneWordAudio(
        claim,
        speech,
        input.voiceId,
        { audioSynthesisUsageRepository: repo.audioSynthesisUsageRepository },
        deps,
      )
    } catch (error) {
      // 資格情報・権限・voice・保存先の誤りは全語で同じく失敗するので、失敗回数を増やさずに戻して止める（他の確保済みの語は 30 分後に回収される）
      await repo.wordAudioRepository.releaseClaim(claim)
      throw error
    }

    const claimResult = await repo.wordAudioRepository.completeClaim(claim, outcome, deps.now())
    if (claimResult !== "ready") {
      logger.info("word audio processed", {
        claimedStatus: claim.claimedStatus,
        lemma: claim.lemma,
        result: claimResult,
        ...(outcome.kind === "failed" ? { error: outcome.error } : {}),
      })
    }
    await deletePreviousWordAudio(claim, outcome, claimResult, { audioStorage: deps.audioStorage })

    if (claimResult === "failed") runResult.failedCount++
    if (claimResult === "lost_claim") {
      runResult.lostClaimCount++
      logger.warn("word audio was reclaimed by another run; the result was discarded", { lemma: claim.lemma })
    }
    if (claimResult === "ready") runResult.readyCount++
    if (claimResult === "retry_later") runResult.retryLaterCount++
  }
  return runResult
}
