/**
 * 名前の「Redis」はヘルスチェックの対象を指し、実装に使う技術を指すものではない
 */
export interface RedisHealthRepository {
  /**
   * Redis に PING を送り、応答が返るかを確かめる。つながらない・失敗したら throw する
   */
  ping(): Promise<void>
}
