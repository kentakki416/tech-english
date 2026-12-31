import type { WordAudio } from "@repo/domain"

/**
 * 確保したときの行の状態。
 *
 * - generating: まだ行が無い見出し語（insert）・pending（作り直し待ち）。作る間は api が「準備中」として扱う
 * - ready: voice が今と違う ready。状態を ready のまま確保し、作り直す間も前の音声を出し続ける
 */
export type WordAudioClaimStatus = Extract<WordAudio["status"], "generating" | "ready">

/**
 * 生成タスクが確保した見出し語。結果の書き込みは `WHERE id = ? AND status = claimedStatus AND generation_started_at = ?` で行い、
 * 処理が 30 分を超えて別の実行に回収・再確保された行を、古い実行が上書きしないようにする
 */
export type ClaimedWordAudio = Pick<WordAudio, "id" | "lemma"> & {
  claimedStatus: WordAudioClaimStatus
  generationStartedAt: Date
  /**
   * 前の成功の mp3 のキー。まだ成功していなければ null
   */
  previousAudioKey: string | null
}

/**
 * 1 語の生成の結果。ready は音声を作って保存した、failed は音声合成・保存に失敗した（失敗回数を増やす）
 */
export type WordAudioClaimOutcome =
  | (Pick<WordAudio, "billedCharacters" | "voiceId"> & { audioKey: string; kind: "ready"; textHash: string })
  | { error: string; kind: "failed"; maxAttempts: number }

/**
 * completeClaim の結果
 *
 * - ready: ready にした
 * - failed: 失敗が上限に達した。generating で確保した行は failed にし、ready のまま確保した行は ready のまま前の音声を出し続ける
 * - retry_later: 失敗したが上限に達していない。generating で確保した行は pending に戻し、ready のまま確保した行は ready のまま（次の実行でやり直す）
 * - lost_claim: 確保が 30 分を過ぎて回収・再確保されていた（何も書かない）
 */
export type WordAudioClaimResult = "failed" | "lost_claim" | "ready" | "retry_later"

export interface WordAudioRepository {
  /**
   * 短いトランザクションで、pending の行 → まだ行が無い見出し語（調べた単語 → 公開中の問題の用語集 → 最初の束）→ voice が今と違う ready の行
   * （確保中でなく、失敗が maxAttempts 未満）の順に limit 件まで確保し、確保した順に返す。pending と新しい見出し語は generating に、
   * voice が違う ready の行は ready のまま generation_started_at だけを入れる
   */
  claimTargets(input: { limit: number; maxAttempts: number; now: Date; staleBefore: Date; voiceId: string }): Promise<ClaimedWordAudio[]>
  /**
   * 確保した行に生成の結果を書いて、その結果を返す。確保が古ければ何も書かずに lost_claim、失敗は失敗回数を増やして、
   * 上限に達したかで failed か retry_later を返す
   */
  completeClaim(claim: ClaimedWordAudio, outcome: WordAudioClaimOutcome, now: Date): Promise<WordAudioClaimResult>
  /**
   * 確保を、失敗回数を増やさずに外す（generating で確保した行は pending に戻し、ready のまま確保した行は generation_started_at だけを null にする）。
   * 確保が古ければ何もしない
   */
  releaseClaim(claim: ClaimedWordAudio): Promise<void>
  /**
   * generating のまま startedBefore より前に確保された行を pending に戻す（件数を返す）。前回の実行が途中で落ちた場合の回収
   */
  releaseStaleGenerating(startedBefore: Date): Promise<number>
}
