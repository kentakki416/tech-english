import { logger } from "@repo/logger"

import type { DataWarehouse } from "./types/data-warehouse"

/**
 * 何も書き込まない DataWarehouse。insertAll は成功を返すので、イベントを記録する環境で使うと、イベントが黙って消える
 */
export class NoopDataWarehouse implements DataWarehouse {
  /**
   * 書き込まずに、捨てた行の数と table を debug のログに出す
   */
  public async insertAll(table: string, rows: Record<string, unknown>[]): Promise<void> {
    logger.debug("data warehouse is disabled, skipped insert", {
      count: rows.length,
      table,
    })
  }

  public async close(): Promise<void> {
    // 閉じる接続が無いので、何もしない
  }
}
