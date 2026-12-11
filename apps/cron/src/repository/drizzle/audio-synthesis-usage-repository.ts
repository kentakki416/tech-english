import { audioSynthesisUsages, DrizzleClient, gte, sql } from "@repo/db"

import type { AudioSynthesisUsageRepository, AudioSynthesisUsageTarget } from "../audio-synthesis-usage-repository"

export class DrizzleAudioSynthesisUsageRepository implements AudioSynthesisUsageRepository {
  private _db: DrizzleClient

  constructor(db: DrizzleClient) {
    this._db = db
  }

  /**
   * 課金された文字数を `audio_synthesis_usages` テーブルに 1 行書く。対象が問題なら `passage_id` カラム、単語の発音なら
   * `word_audio_id` カラムに ID を入れ、もう片方は null にする
   */
  public async record(input: { characters: number; now: Date; target: AudioSynthesisUsageTarget }): Promise<void> {
    const targetIdColumns = "passageId" in input.target
      ? { passageId: input.target.passageId, wordAudioId: null }
      : { passageId: null, wordAudioId: input.target.wordAudioId }
    await this._db
      .insert(audioSynthesisUsages)
      .values({ characters: input.characters, createdAt: input.now, ...targetIdColumns, updatedAt: input.now })
  }

  /**
   * `audio_synthesis_usages` テーブルの `created_at` カラムが since 以降の行の文字数の合計を、primary から読んで数値で返す。記録が無ければ 0
   */
  public async sumCharactersSinceFromPrimary(since: Date): Promise<number> {
    /**
     * 直前に書いた記録を数え落とさないよう primary から読む（read replica の遅れで上限を超えないため）
     */
    const [row] = await this._db.$primary
      .select({ total: sql<string>`COALESCE(SUM(${audioSynthesisUsages.characters}), 0)` })
      .from(audioSynthesisUsages)
      .where(gte(audioSynthesisUsages.createdAt, since))
    /**
     * SUM は bigint を文字列で返すので数値にする
     */
    return Number(row?.total ?? 0)
  }
}
