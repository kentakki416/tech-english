import { COLLECTOR_USER_AGENT } from "../const/collector"

/**
 * 連絡先の URL（サービスのトップ）があれば `TechEnglishBot/1.0 (+url)` にする
 */
export const buildCollectorUserAgent = (contactUrl: string | undefined): string =>
  contactUrl ? `${COLLECTOR_USER_AGENT} (+${contactUrl})` : COLLECTOR_USER_AGENT
