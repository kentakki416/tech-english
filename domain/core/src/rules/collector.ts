import { COLLECTOR_USER_AGENT } from "../const/collector"

/**
 * 英文を収集するリクエストに付ける User-Agent を作る。連絡先の URL（サービスのトップ）があれば `{COLLECTOR_USER_AGENT} (+url)`、無ければ COLLECTOR_USER_AGENT を返す
 */
export const buildCollectorUserAgent = (contactUrl: string | undefined): string =>
  contactUrl ? `${COLLECTOR_USER_AGENT} (+${contactUrl})` : COLLECTOR_USER_AGENT
