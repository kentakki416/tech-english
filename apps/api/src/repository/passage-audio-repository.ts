import type { Passage, PassageAudio } from "@repo/domain"

import type { TransactionContext } from "./transaction"

export type PassageAudioWithPassage = {
  /**
   * 音声の行がまだ無ければ null
   */
  audio: PassageAudio | null
  passage: Pick<Passage, "publishedAt" | "status">
}

/**
 * 問題の読み上げの音声（`passage_audios` テーブル）のリポジトリ。行を作り生成の結果を書くのは cron の generate:audio なので、
 * 読み取りと、失敗した生成の再試行・作り直しの依頼だけを持つ
 */
export interface PassageAudioRepository {
  /**
   * 問題の読み上げの音声を、問題の状態と公開日時と合わせて返す。音声の行が無ければ audio は null、問題が無ければ null
   */
  findByPassageId(passageId: number): Promise<PassageAudioWithPassage | null>
  /**
   * findByPassageId を複数の問題で 1 回に引く。passage_id → 結果。存在しない問題は含まない
   */
  findByPassageIds(passageIds: number[]): Promise<Map<number, PassageAudioWithPassage>>
  /**
   * status = 'ready' のときだけ作り直しを依頼する（regenerate_requested_at = now、attempt_count = 0、last_error = null）。
   * updated_at は変えない。行が無い・ready でないときは何もせず false
   */
  requestRegeneration(passageId: number, now: Date): Promise<boolean>
  /**
   * status = 'failed' のときだけ pending に戻す（attempt_count = 0、last_error = null）。
   * 行が無い・failed でない（同時に状態が変わった）ときは何もせず false。tx を渡すとそのトランザクションで書く
   */
  resetFailed(passageId: number, tx?: TransactionContext): Promise<boolean>
}
