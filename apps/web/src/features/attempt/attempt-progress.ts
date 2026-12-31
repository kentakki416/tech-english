import type { SubmitAttemptRequest } from "@repo/api-schema"

// 端末（localStorage）に保存する挑戦の途中経過。
// ブラウザでだけ動かすので `server-only` を付けない。
// localStorage はサイトのデータを保存しない設定や容量超過で例外になるため、読み書きはすべて try / catch で包み、失敗しても画面は動かす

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
   * 読み上げを LISTENED_THRESHOLD_MS 以上聞いたブロックの添字。読み上げより前の版で保存したものには無い
   * （版は上げない。上げると解答中の挑戦の途中経過〈回答・経過秒数〉が読めなくなるため）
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
   * 提出の word_lookups の項目と同じ値を、キーを camelCase にして持つ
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
 * 挑戦の途中経過を保存する localStorage のキー（`attempt-progress:42`）を作る
 */
const buildAttemptProgressKey = (attemptId: number): string => `${ATTEMPT_PROGRESS_KEY_PREFIX}${attemptId}`

/**
 * 値が、null でも配列でもないオブジェクトかを返す
 */
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value)

/**
 * localStorage から読んだ値が、今の版の挑戦の途中経過の形かを返す（古い版・壊れた値は false）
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
 * 挑戦の途中経過を localStorage から読む。保存が無い・版が違う・JSON が壊れている・localStorage が使えないときは null
 */
export const readAttemptProgress = (attemptId: number): AttemptProgress | null => {
  try {
    const raw = window.localStorage.getItem(buildAttemptProgressKey(attemptId))
    if (raw === null) return null
    const parsed: unknown = JSON.parse(raw)
    return isAttemptProgress(parsed) ? parsed : null
  } catch {
    return null
  }
}

/**
 * 挑戦の途中経過を、今の版を付けて localStorage に保存する。保存できなくても何もしない
 */
export const writeAttemptProgress = (attemptId: number, progress: Omit<AttemptProgress, "version">): void => {
  const savedProgress: AttemptProgress = { ...progress, version: ATTEMPT_PROGRESS_VERSION }
  try {
    window.localStorage.setItem(buildAttemptProgressKey(attemptId), JSON.stringify(savedProgress))
  } catch {
    // 保存できなくても解答は続けられる（別の端末で再開したときと同じく 0 からになるだけ）
  }
}

/**
 * localStorage の挑戦の途中経過を消す。消せなくても何もしない
 */
export const removeAttemptProgress = (attemptId: number): void => {
  try {
    window.localStorage.removeItem(buildAttemptProgressKey(attemptId))
  } catch {
    // 消せなくても次に同じ挑戦 ID を読むことは無いので無視する
  }
}
