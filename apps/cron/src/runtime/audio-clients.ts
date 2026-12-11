import { resolve } from "node:path"

import { PollyClient } from "@aws-sdk/client-polly"

import { convertErrorToMessage } from "@repo/errors"
import { logger } from "@repo/logger"
import { createStorage, type Storage } from "@repo/storage"

import { FakeTtsClient, isPollyVoiceId, PollyTtsClient, type TtsClient } from "../client/polly"
import { AUDIO_CACHE_CONTROL, POLLY_MAX_ATTEMPTS } from "../const/audio"
import { env } from "../env"
import { isAudioStorageAllowed } from "../lib/audio"

/**
 * TTS_PROVIDER の音声合成のクライアントを作る。fake なら FakeTtsClient、polly なら PollyTtsClient を返す（TTS_VOICE_ID が Polly の voice でなければ throw）。
 * polly で AWS の資格情報を解決できなければ、production では throw し、それ以外は warn のログを出して null を返す
 */
export const createTtsClient = async (taskName: string): Promise<TtsClient | null> => {
  if (env.TTS_PROVIDER === "fake") return new FakeTtsClient()
  if (!isPollyVoiceId(env.TTS_VOICE_ID)) {
    throw new Error(`TTS_VOICE_ID is not a Polly voice: ${env.TTS_VOICE_ID}`)
  }
  const polly = new PollyClient({ maxAttempts: POLLY_MAX_ATTEMPTS, region: env.AWS_REGION })
  try {
    await polly.config.credentials()
  } catch (error) {
    polly.destroy()
    /**
     * production 以外は、ローカルに資格情報が無くてもタスクを失敗にしない
     */
    if (env.NODE_ENV === "production") throw error
    logger.warn(
      `AWS credentials are not available, so ${taskName} does nothing (unset TTS_PROVIDER or set it to fake to generate silent audio locally)`,
      { error: convertErrorToMessage(error) },
    )
    return null
  }
  return new PollyTtsClient(polly)
}

/**
 * env の mp3 の保存先を今の環境で使ってよいかを確かめ、production で AUDIO_STORAGE_TYPE=local なら throw する
 */
export const assertAudioStorageAllowed = (taskName: string): void => {
  if (isAudioStorageAllowed({ nodeEnv: env.NODE_ENV, storageType: env.AUDIO_STORAGE_TYPE })) return
  throw new Error(
    `AUDIO_STORAGE_TYPE=local cannot be used in production (${taskName}): the mp3 files would be written to the container's ephemeral storage ` +
      "while the audio rows become ready. Set AUDIO_STORAGE_TYPE=s3 and AUDIO_STORAGE_S3_BUCKET",
  )
}

/**
 * AUDIO_STORAGE_TYPE の mp3 の保存先を作る。s3 で bucket があれば S3（Cache-Control は AUDIO_CACHE_CONTROL）、
 * それ以外は AUDIO_STORAGE_LOCAL_DIR に保存して /media で配信するローカルの保存先
 */
export const createAudioStorage = (): Storage => {
  if (env.AUDIO_STORAGE_TYPE === "s3" && env.AUDIO_STORAGE_S3_BUCKET) {
    const bucket = env.AUDIO_STORAGE_S3_BUCKET
    return createStorage({
      bucket,
      cacheControl: AUDIO_CACHE_CONTROL,
      publicUrlBase: `s3://${bucket}`,
      region: env.AWS_REGION,
      type: "s3",
    })
  }
  return createStorage({ baseDir: resolve(env.AUDIO_STORAGE_LOCAL_DIR), publicUrlPrefix: "/media", type: "local" })
}
