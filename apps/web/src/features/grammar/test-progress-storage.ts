import { type GrammarAnswerResponse, grammarAnswerSchema } from "@repo/api-schema"

/**
 * 端末（localStorage）に保存する章末テストの答えている途中の答え。
 * ブラウザでだけ動かすので `server-only` を付けない。
 * localStorage はプライベートブラウズや容量超過で例外になるため、読み書きはすべて try / catch で包み、失敗しても画面は動かす（保存できなくても受けられる）
 */

const GRAMMAR_TEST_PROGRESS_KEY_PREFIX = "grammar-test-progress:"

const GRAMMAR_TEST_PROGRESS_VERSION = 1

export type SavedGrammarTestProgress = {
  activeSeconds: number
  /**
   * 問題のキー → 答え
   */
  answers: Record<string, GrammarAnswerResponse>
  clientActivityId: string
  currentIndex: number
  /**
   * 保存したときの問題（教材が直ったかを見分ける）
   */
  exercisesFingerprint: string
  /**
   * 採点を送って、成否がまだ分からない。続きから開いても答えを変えさせず、同じ答えで送り直させる
   */
  isSubmitPending: boolean
  savedAt: number
  version: typeof GRAMMAR_TEST_PROGRESS_VERSION
}

/**
 * 章末テストの答えている途中を保存する localStorage のキーを作る。利用者の ID を入れ、同じ端末でほかの人の答えを出さない
 */
export const buildGrammarTestProgressKey = (userId: number, chapterKey: string): string =>
  `${GRAMMAR_TEST_PROGRESS_KEY_PREFIX}${userId}:${chapterKey}`

/**
 * 値が、配列でないオブジェクトかを返す
 */
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value)

/**
 * localStorage から読んだ値が、今の版の章末テストの答えている途中の形（答えの形も含む）かを返す
 */
const isSavedGrammarTestProgress = (value: unknown): value is SavedGrammarTestProgress =>
  isRecord(value)
  && value.version === GRAMMAR_TEST_PROGRESS_VERSION
  && typeof value.activeSeconds === "number"
  && isRecord(value.answers)
  && Object.values(value.answers).every(answer => grammarAnswerSchema.safeParse(answer).success)
  && typeof value.clientActivityId === "string"
  && typeof value.currentIndex === "number"
  && typeof value.exercisesFingerprint === "string"
  && typeof value.isSubmitPending === "boolean"
  && typeof value.savedAt === "number"

/**
 * localStorage から章末テストの答えている途中を読む。保存が無い・版が違う・JSON が壊れている・答えの形が違う・localStorage が使えないときは null
 */
export const readGrammarTestProgress = (key: string): SavedGrammarTestProgress | null => {
  try {
    const raw = window.localStorage.getItem(key)
    if (raw === null) return null
    const parsed: unknown = JSON.parse(raw)
    return isSavedGrammarTestProgress(parsed) ? parsed : null
  } catch {
    return null
  }
}

/**
 * 章末テストの答えている途中を、今の版を付けて localStorage に保存する。保存できなくても何もしない
 */
export const writeGrammarTestProgress = (key: string, progress: Omit<SavedGrammarTestProgress, "version">): void => {
  try {
    window.localStorage.setItem(key, JSON.stringify({ ...progress, version: GRAMMAR_TEST_PROGRESS_VERSION }))
  } catch {
    return
  }
}

/**
 * localStorage の章末テストの答えている途中を消す。clientActivityId を渡すと、その受験の保存のときだけ消す（別のタブで始めた受験の保存を消さない）
 */
export const clearGrammarTestProgress = (key: string, clientActivityId?: string): void => {
  if (clientActivityId !== undefined && readGrammarTestProgress(key)?.clientActivityId !== clientActivityId) return
  try {
    window.localStorage.removeItem(key)
  } catch {
    return
  }
}
