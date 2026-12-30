/**
 * アプリの名前・説明・言語・タイムゾーン。client component からも import するので、秘密の値は置かない（env は src/env.ts に置く）
 */
export const appConfig = {
  description: "tech-english の管理画面",
  lang: "ja",
  locale: "ja-JP",
  name: "tech-english admin",
  /**
   * 日時の表示だけに使う。ダッシュボードの集計の日の区切りは api の `@repo/domain` の ADMIN_STATS_TIME_ZONE なので、変えるときは両方を変える
   */
  timeZone: "Asia/Tokyo",
} as const
