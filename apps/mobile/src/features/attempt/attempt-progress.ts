import AsyncStorage from "@react-native-async-storage/async-storage"

import type { SubmitAttemptRequest } from "@repo/api-schema"

/**
 * 端末（AsyncStorage）に保存する挑戦の途中経過。
 * 形は web の `attempt-progress.ts`（localStorage）と同じ。読み書きはすべて try / catch で包み、失敗しても画面は動かす
 */

/**
 * キーは挑戦 ID ごと（`attempt-progress:42`）
 */
export const ATTEMPT_PROGRESS_KEY_PREFIX = "attempt-progress:"

const ATTEMPT_PROGRESS_VERSION = 1

type SubmitWordLookup = SubmitAttemptRequest["word_lookups"][number]

export type AttemptProgress = {
  /**
   * 設問 ID → 選んだ選択肢の添字
   */
  answers: Record<number, number>
  elapsedSeconds: number
  /**
   * 読み上げを 1 秒以上聞いたブロックの添字。読み上げより前の版で保存したものには無い
   * （版は上げない。上げると解答中の挑戦の途中経過〈回答・経過秒数〉が読めなくなるため。web と同じ）
   */
  listenedBlockIndexes?: number[]
  /**
   * 和訳を一度でも見たブロックの添字
   */
  translatedBlockIndexes: number[]
  /**
   * 和訳を一度でも出した設問の ID。設問の和訳より前の版で保存したものには無い
   */
  translatedQuestionIds?: number[]
  version: typeof ATTEMPT_PROGRESS_VERSION
  /**
   * 提出の word_lookups にそのまま使う
   */
  wordLookups: {
    glossaryEntryId: SubmitWordLookup["glossary_entry_id"]
    lemma: SubmitWordLookup["lemma"]
    source: SubmitWordLookup["source"]
    surface: SubmitWordLookup["surface"]
  }[]
}

export type WordLookupRecord = AttemptProgress["wordLookups"][number]

/**
 * 挑戦の途中経過を保存する AsyncStorage のキー（`attempt-progress:42`）を、挑戦 ID から作る
 */
const buildAttemptProgressKey = (attemptId: number): string => `${ATTEMPT_PROGRESS_KEY_PREFIX}${attemptId}`

/**
 * 値が、配列でも null でもないオブジェクトかを判定する
 */
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value)

/**
 * AsyncStorage から読んだ値が、今の版の途中経過の形（回答・経過秒数・ブロックの添字・設問の ID・単語の記録）かを判定する。
 * 古い版・壊れた値では false を返す
 */
const isAttemptProgress = (value: unknown): value is AttemptProgress =>
  isRecord(value)
  && value.version === ATTEMPT_PROGRESS_VERSION
  && isRecord(value.answers)
  && Object.values(value.answers).every(choice => typeof choice === "number")
  && typeof value.elapsedSeconds === "number"
  && (value.listenedBlockIndexes === undefined
    || (Array.isArray(value.listenedBlockIndexes) && value.listenedBlockIndexes.every(index => typeof index === "number")))
  && Array.isArray(value.translatedBlockIndexes)
  && value.translatedBlockIndexes.every(index => typeof index === "number")
  && (value.translatedQuestionIds === undefined
    || (Array.isArray(value.translatedQuestionIds) && value.translatedQuestionIds.every(id => typeof id === "number")))
  && Array.isArray(value.wordLookups)
  && value.wordLookups.every(lookup => isRecord(lookup) && typeof lookup.lemma === "string" && typeof lookup.surface === "string")

/**
 * 挑戦の途中経過を端末（AsyncStorage）から読む。保存が無い・版が違う・JSON が壊れている・AsyncStorage が読めないときは null を返す
 */
export const readAttemptProgress = async (attemptId: number): Promise<AttemptProgress | null> => {
  try {
    const raw = await AsyncStorage.getItem(buildAttemptProgressKey(attemptId))
    if (raw === null) return null
    const parsed: unknown = JSON.parse(raw)
    return isAttemptProgress(parsed) ? parsed : null
  } catch {
    return null
  }
}

/**
 * 挑戦の途中経過に今の版を付けて、端末（AsyncStorage）に保存する。保存できなくても投げない
 */
export const writeAttemptProgress = async (attemptId: number, progress: Omit<AttemptProgress, "version">): Promise<void> => {
  /**
   * 呼び出し側が今の版を知らなくてよいよう、版は書き込むときに付ける
   */
  const value: AttemptProgress = { ...progress, version: ATTEMPT_PROGRESS_VERSION }
  try {
    await AsyncStorage.setItem(buildAttemptProgressKey(attemptId), JSON.stringify(value))
  } catch {
    /**
     * 保存できなくても解答は続けられる（別の端末で再開したときと同じく 0 からになるだけ）
     */
  }
}

/**
 * 挑戦の途中経過を端末（AsyncStorage）から消す。消せなくても投げない
 */
export const removeAttemptProgress = async (attemptId: number): Promise<void> => {
  try {
    await AsyncStorage.removeItem(buildAttemptProgressKey(attemptId))
  } catch {
    /**
     * 消せなくても次に同じ挑戦 ID を読むことは無いので無視する
     */
  }
}
