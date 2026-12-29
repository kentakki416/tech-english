import type { PassageAudioPart } from "@repo/domain"
import { describeError } from "@repo/errors"
import { logger } from "@repo/logger"
import type { Storage } from "@repo/storage"

import type { TtsClient } from "../../client/polly"
import { MAX_AUDIO_ATTEMPTS, POLLY_MAX_BILLED_CHARACTERS, STALE_CLAIM_MINUTES } from "../../const/audio"
import {
  buildAudioKey,
  buildSpeechText,
  calculateAudioTextHash,
  convertSpeechMarksToWordTimings,
  estimateBilledCharacters,
  getBillingMonthStart,
  isFatalAudioGenerationError,
  listReadAloudBlocks,
  listUnusedAudioKeys,
  measureMp3DurationMs,
  splitSpeechText,
} from "../../lib/audio"
import type {
  AudioClaimOutcome,
  AudioClaimResult,
  AudioSynthesisUsageRepository,
  CalculateTextHash,
  ClaimedAudioTarget,
  PassageAudioRepository,
} from "../../repository"

const MILLIS_PER_MINUTE = 60 * 1000

export type GenerateAudioInput = {
  maxPassagesPerRun: number
  /**
   * 今月（UTC の暦月）に Polly で課金してよい文字数（AUDIO_MONTHLY_CHARACTER_LIMIT）
   */
  monthlyCharacterLimit: number
  /**
   * passage_audios.voice_id と text_hash に入れる voice（buildAudioVoiceId の値。fake は `fake:<voice>`）。音声合成にもそのまま渡す（FakeTtsClient は voice を見ない）
   */
  voiceId: string
}

export type GenerateAudioResult = {
  /**
   * 失敗が上限に達した件数
   */
  failedCount: number
  /**
   * 月の上限（monthlyCharacterLimit）に達して止めたか
   */
  isMonthlyLimitReached: boolean
  /**
   * 確保が 30 分を過ぎて別の実行に取り直されていた件数（結果を捨てた）
   */
  lostClaimCount: number
  /**
   * 取り下げた問題の音声（mp3 と行）を消した件数
   */
  purgedCount: number
  readyCount: number
  /**
   * 失敗したが上限に達していないので次の実行に回した件数
   */
  retryLaterCount: number
  /**
   * 生成中に本文が変わったので pending に戻した件数（次の実行で作り直す）
   */
  textChangedCount: number
  unchangedCount: number
}

type AudioPlan =
  | { kind: "unchanged"; textHash: string }
  | { estimatedCharacters: number; keyRevision: number | undefined; kind: "generate"; textHash: string }

/**
 * 1 件の処理の方針を決める。前の成功のマニフェストがあり、その本文のハッシュ（voice と AUDIO_TEXT_VERSION を含む）が今と同じで、
 * 作り直しの依頼も無ければ、行の状態を問わず unchanged（作り直さない）にする。それ以外は generate にして課金文字数の見込みを添え、
 * 作り直しの依頼で hash が同じときは保存キーに確保の時刻（keyRevision）を入れる
 */
const planPassageAudio = (target: ClaimedAudioTarget, calculateTextHash: CalculateTextHash): AudioPlan => {
  const textHash = calculateTextHash(target.blocks)
  const hasSameText = target.previous !== null && target.previous.manifest !== null && target.previous.textHash === textHash
  /**
   * admin の再試行・手動の UPDATE などで pending に戻された ready の行でも Polly を呼ばない。
   * manifest がある行の text_hash はその manifest のもので、その mp3 は別の生成が成功して置き換わるまで消さないので、そのまま使える
   */
  if (hasSameText && !target.isRegenerationRequested) return { kind: "unchanged", textHash }
  return {
    estimatedCharacters: estimateBilledCharacters(target.blocks),
    /**
     * 前の mp3 と別のキーにして、CDN の長期キャッシュに前の音声が残らないようにする
     */
    keyRevision: hasSameText ? target.generationStartedAt.getTime() : undefined,
    kind: "generate",
    textHash,
  }
}

/**
 * 1 件分の音声を作る（トランザクションの外）。読み上げるブロックをパートに分けて音声合成し、mp3 を保存して、マニフェストと課金文字数を ready の outcome で返す。
 * 課金された文字数は Polly のリクエストごとに audio_synthesis_usages に記録する（失敗した問題の分も数える）。
 * 設定の誤り（isFatalAudioGenerationError。Polly の資格情報・権限・voice、保存先の権限・bucket など）は throw し、それ以外の失敗は failed の outcome にする
 */
const generatePassageAudio = async (
  target: ClaimedAudioTarget,
  plan: Extract<AudioPlan, { kind: "generate" }>,
  voiceId: string,
  repo: { audioSynthesisUsageRepository: AudioSynthesisUsageRepository },
  deps: { audioStorage: Storage; now: () => Date; ttsClient: TtsClient },
): Promise<AudioClaimOutcome> => {
  /**
   * 課金された文字数を、この問題の分として audio_synthesis_usages に 1 行記録する。0 以下なら記録しない
   */
  const recordBilledCharacters = async (characters: number): Promise<void> => {
    /**
     * CHECK 制約（characters > 0）に合わせ、課金の無い応答（RequestCharacters が無い）は記録しない
     */
    if (characters <= 0) return
    await repo.audioSynthesisUsageRepository.record({ characters, now: deps.now(), target: { passageId: target.passageId } })
  }

  try {
    let billedCharacters = 0
    const manifestBlocks: { blockIndex: number; parts: PassageAudioPart[] }[] = []
    for (const block of listReadAloudBlocks(target.blocks)) {
      const speech = buildSpeechText(block.text)
      const audioParts: PassageAudioPart[] = []
      for (const [partIndex, speechPart] of splitSpeechText(speech.speechText, POLLY_MAX_BILLED_CHARACTERS).entries()) {
        const synthesized = await deps.ttsClient.synthesize({ recordBilledCharacters, text: speechPart.text, voiceId })
        const durationMs = measureMp3DurationMs(synthesized.audio)
        const words = convertSpeechMarksToWordTimings({ durationMs, marks: synthesized.marks, part: speechPart, speech })
        const audioKey = buildAudioKey({
          blockIndex: block.blockIndex,
          partIndex,
          passageId: target.passageId,
          revision: plan.keyRevision,
          textHash: plan.textHash,
        })
        /**
         * save の戻り値の URL は使わない（マニフェストにはキーだけを保存する）
         */
        await deps.audioStorage.save(audioKey, synthesized.audio)
        billedCharacters += synthesized.billedCharacters
        audioParts.push({ durationMs, key: audioKey, words })
      }
      manifestBlocks.push({ blockIndex: block.blockIndex, parts: audioParts })
    }
    return { billedCharacters, kind: "ready", manifest: { blocks: manifestBlocks }, textHash: plan.textHash, voiceId }
  } catch (error) {
    if (isFatalAudioGenerationError(error)) throw error
    return { error: describeError(error), kind: "failed", maxAttempts: MAX_AUDIO_ATTEMPTS }
  }
}

/**
 * 保存先の mp3 を keys の分だけ消し、すべて消せたら true を返す。保存先の設定の誤り（isFatalAudioGenerationError。権限・bucket など）は throw し、
 * それ以外の失敗は warn を出して残りを続け、false を返す
 */
const deleteAudioKeys = async (keys: string[], passageId: number, audioStorage: Storage): Promise<boolean> => {
  let isAllDeleted = true
  for (const key of keys) {
    try {
      await audioStorage.delete(key)
    } catch (error) {
      /**
       * 保存先の設定の誤りは以降の問題でも同じく消せず、mp3 が残り続けるのに気づけないので、throw して実行を止める
       */
      if (isFatalAudioGenerationError(error)) {
        logger.error("failed to delete an audio file because of a storage configuration error", error, { key, passageId })
        throw error
      }
      logger.warn("failed to delete an audio file", { error: describeError(error), key, passageId })
      isAllDeleted = false
    }
  }
  return isAllDeleted
}

/**
 * completeClaim の結果に応じて、使わなくなった mp3 を消す。ready なら前の mp3 のうち今回使わないもの、text_changed（生成中に本文が変わった）なら
 * 今回作った mp3 のうち前に無いものを消し、それ以外の結果では何も消さない
 */
const cleanUpAudioFiles = async (
  target: ClaimedAudioTarget,
  outcome: AudioClaimOutcome,
  claimResult: AudioClaimResult,
  deps: { audioStorage: Storage },
): Promise<void> => {
  if (outcome.kind !== "ready") return
  const previousManifest = target.previous?.manifest ?? null
  /**
   * lost_claim は何も消さない（取り直した実行が同じキーに書いているかもしれないため）。
   * 消せなかった mp3 は残っても実害は無いので、失敗は deleteAudioKeys の warn だけにする
   */
  if (claimResult === "ready") {
    await deleteAudioKeys(listUnusedAudioKeys(previousManifest, outcome.manifest), target.passageId, deps.audioStorage)
  }
  if (claimResult === "text_changed") {
    await deleteAudioKeys(listUnusedAudioKeys(outcome.manifest, previousManifest), target.passageId, deps.audioStorage)
  }
}

/**
 * ライセンスなどで取り下げた問題の mp3 を残さないため、却下（rejected）された問題と、ソースの削除で消えた問題の音声を消し、消した件数を返す。
 * mp3 をすべて消せたら行を消し、消せなかった mp3 があれば行を残して次の実行でやり直す。
 * 非公開（draft）の問題と、確保中（generation_started_at が staleBefore 以降）の行は消さない
 */
const purgeWithdrawnAudios = async (
  staleBefore: Date,
  repo: { passageAudioRepository: PassageAudioRepository },
  deps: { audioStorage: Storage },
): Promise<number> => {
  let purgedCount = 0
  /**
   * 非公開（draft）の問題は、再公開で同じ本文なら作り直さずに使うので消さない
   */
  for (const withdrawnAudio of await repo.passageAudioRepository.findWithdrawn(staleBefore)) {
    const audioKeys = listUnusedAudioKeys(withdrawnAudio.manifest, null)
    /**
     * 消せなかった mp3 があれば行を残す（行のマニフェストが残りのキーを指すため）
     */
    if (!await deleteAudioKeys(audioKeys, withdrawnAudio.passageId, deps.audioStorage)) continue
    await repo.passageAudioRepository.deleteByPassageId(withdrawnAudio.passageId)
    logger.info("audio of a withdrawn passage was deleted", { keyCount: audioKeys.length, passageId: withdrawnAudio.passageId })
    purgedCount++
  }
  return purgedCount
}

/**
 * 今月の課金文字数に、この問題の課金文字数の見込みを足すと月の上限（monthlyCharacterLimit）を超えるかと、今月の課金文字数を返す
 */
const checkMonthlyLimit = async (
  plan: Extract<AudioPlan, { kind: "generate" }>,
  input: GenerateAudioInput,
  repo: { audioSynthesisUsageRepository: AudioSynthesisUsageRepository },
  deps: { now: () => Date },
): Promise<{ isOver: boolean; usedCharacters: number }> => {
  const usedCharacters = await repo.audioSynthesisUsageRepository.sumCharactersSinceFromPrimary(getBillingMonthStart(deps.now()))
  return { isOver: usedCharacters + plan.estimatedCharacters > input.monthlyCharacterLimit, usedCharacters }
}

/**
 * 生成の結果から、ログに添える項目（ready は課金文字数とパートの数、failed はエラー）を作る
 */
const summarizeOutcome = (outcome: AudioClaimOutcome) => {
  if (outcome.kind === "ready") {
    return {
      billedCharacters: outcome.billedCharacters,
      partCount: outcome.manifest.blocks.reduce((total, block) => total + block.parts.length, 0),
    }
  }
  if (outcome.kind === "failed") return { error: outcome.error }
  return {}
}

/**
 * generate:audio の本体。公開済みの問題の読み上げの音声を作る。
 *
 * 1. generating のまま 30 分以上たった行を pending に戻す
 * 2. 取り下げた問題の音声（mp3 と行）を消す
 * 3. 対象を古い順に確保する（短いトランザクション。FOR UPDATE SKIP LOCKED）。voice の変更・作り直しの依頼の ready の行は ready のまま確保する
 * 4. 1 件ずつ、トランザクションの外で音声を作る。作る前に今月の課金文字数 + 見込みが月の上限を超えるなら、残りの確保を外して止める。
 *    1 件の失敗で他の件は止めない
 * 5. 確保した時刻を条件に結果を書き、使わなくなった mp3 を消す
 */
export const generateAudio = async (
  input: GenerateAudioInput,
  repo: { audioSynthesisUsageRepository: AudioSynthesisUsageRepository; passageAudioRepository: PassageAudioRepository },
  deps: { audioStorage: Storage; now: () => Date; ttsClient: TtsClient },
): Promise<GenerateAudioResult> => {
  const runResult: GenerateAudioResult = {
    failedCount: 0,
    isMonthlyLimitReached: false,
    lostClaimCount: 0,
    purgedCount: 0,
    readyCount: 0,
    retryLaterCount: 0,
    textChangedCount: 0,
    unchangedCount: 0,
  }
  /**
 * 本文から、今の voice を含めた読み上げの text_hash を求める
 */
  const calculateTextHash: CalculateTextHash = (blocks) => calculateAudioTextHash({ blocks, voiceId: input.voiceId })

  const now = deps.now()
  const staleBefore = new Date(now.getTime() - STALE_CLAIM_MINUTES * MILLIS_PER_MINUTE)
  const releasedCount = await repo.passageAudioRepository.releaseStaleGenerating(staleBefore)
  if (releasedCount > 0) logger.warn("stale generating audios were released", { releasedCount })

  runResult.purgedCount = await purgeWithdrawnAudios(
    staleBefore,
    { passageAudioRepository: repo.passageAudioRepository },
    { audioStorage: deps.audioStorage },
  )

  const targets = await repo.passageAudioRepository.claimTargets({
    calculateTextHash,
    limit: input.maxPassagesPerRun,
    maxAttempts: MAX_AUDIO_ATTEMPTS,
    now,
    staleBefore,
    voiceId: input.voiceId,
  })
  logger.info("audio targets claimed", {
    count: targets.length,
    targets: targets.map((target) => ({ claimedStatus: target.claimedStatus, passageId: target.passageId })),
  })

  for (const [index, target] of targets.entries()) {
    const plan = planPassageAudio(target, calculateTextHash)
    let outcome: AudioClaimOutcome
    if (plan.kind === "unchanged") {
      outcome = { kind: "unchanged", textHash: plan.textHash }
    } else {
      const monthlyUsage = await checkMonthlyLimit(
        plan,
        input,
        { audioSynthesisUsageRepository: repo.audioSynthesisUsageRepository },
        { now: deps.now },
      )
      if (monthlyUsage.isOver) {
        logger.error(
          "generate-audio stopped because the monthly Polly character limit would be exceeded (raise AUDIO_MONTHLY_CHARACTER_LIMIT to continue)",
          undefined,
          {
            estimatedCharacters: plan.estimatedCharacters,
            monthlyCharacterLimit: input.monthlyCharacterLimit,
            passageId: target.passageId,
            usedCharacters: monthlyUsage.usedCharacters,
          },
        )
        /**
         * この問題と残りの確保を、失敗回数を増やさずに外す（generating は pending に戻り、ready のまま確保した行は前の音声のまま）
         */
        for (const remainingTarget of targets.slice(index)) await repo.passageAudioRepository.releaseClaim(remainingTarget)
        runResult.isMonthlyLimitReached = true
        break
      }
      try {
        outcome = await generatePassageAudio(
          target,
          plan,
          input.voiceId,
          { audioSynthesisUsageRepository: repo.audioSynthesisUsageRepository },
          deps,
        )
      } catch (error) {
        /**
         * 資格情報・権限・voice・保存先の誤りは全件で同じく失敗するので、失敗回数を増やさずに戻して止める（他の確保済みの行は 30 分後に回収される）。
         * 全件が failed にならないようにし、保存の失敗は Polly の料金もかかるので早く止める
         */
        await repo.passageAudioRepository.releaseClaim(target)
        throw error
      }
    }

    const claimResult = await repo.passageAudioRepository.completeClaim(target, outcome, { calculateTextHash, now: deps.now() })
    logger.info("passage audio processed", {
      claimedStatus: target.claimedStatus,
      passageId: target.passageId,
      result: claimResult,
      ...summarizeOutcome(outcome),
    })
    /**
     * 削除で保存先の設定の誤りが起きたら throw して止める。この行の結果は書き終えているので戻さない（他の確保済みの行は 30 分後に回収される）
     */
    await cleanUpAudioFiles(target, outcome, claimResult, { audioStorage: deps.audioStorage })

    if (claimResult === "failed") runResult.failedCount++
    if (claimResult === "lost_claim") {
      runResult.lostClaimCount++
      logger.warn("passage audio was reclaimed by another run; the result was discarded", { passageId: target.passageId })
    }
    if (claimResult === "ready") runResult.readyCount++
    if (claimResult === "retry_later") runResult.retryLaterCount++
    if (claimResult === "text_changed") runResult.textChangedCount++
    if (claimResult === "unchanged") runResult.unchangedCount++
  }
  return runResult
}
