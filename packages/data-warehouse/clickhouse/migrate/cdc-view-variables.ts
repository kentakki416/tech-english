import type { CdcMode } from "./env"

/**
 * CDC の取り込み先の database。ClickPipe の出力先もローカルと同じ名前にする。
 */
export const CDC_DATABASE = "pg_cdc"

/**
 * CDC の実装ごとに view の SQL に埋める値。CDC_LIVE_FILTER は削除されていない行の条件、CDC_META_COLUMNS は view から外す CDC の列
 */
export const CDC_VIEW_VARIABLES: Record<Exclude<CdcMode, "none">, Record<string, string>> = {
  clickpipes: {
    CDC_DATABASE,
    CDC_LIVE_FILTER: "_peerdb_is_deleted = 0",
    CDC_META_COLUMNS: "_peerdb_synced_at, _peerdb_is_deleted, _peerdb_version",
  },
  materialized_postgresql: {
    CDC_DATABASE,
    CDC_LIVE_FILTER: "_sign = 1",
    CDC_META_COLUMNS: "_sign, _version",
  },
}
