/**
 * 分析用のデータウェアハウスに行を書き込む
 */
export interface DataWarehouse {
  /**
   * 行を table にまとめて書き込む。空配列のときは何もしない。
   */
  insertAll(table: string, rows: Record<string, unknown>[]): Promise<void>
  /**
   * 書き込み先への接続を閉じる
   */
  close(): Promise<void>
}
