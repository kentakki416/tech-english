export interface DatabaseHealthRepository {
  /**
   * DB に問い合わせて、応答が返るかを確かめる。つながらない・問い合わせが失敗したら throw する
   */
  ping(): Promise<void>
}
