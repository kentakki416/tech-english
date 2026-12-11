import { COLLECTOR_USER_AGENT } from "../const/collector"

/**
 * 英文を収集するリクエストに付ける User-Agent を作る。連絡先の URL（サービスのトップ）があれば `TechEnglishBot/1.0 (+url)`、無ければ `TechEnglishBot/1.0` を返す
 */
export const buildCollectorUserAgent = (contactUrl: string | undefined): string =>
  contactUrl ? `${COLLECTOR_USER_AGENT} (+${contactUrl})` : COLLECTOR_USER_AGENT
