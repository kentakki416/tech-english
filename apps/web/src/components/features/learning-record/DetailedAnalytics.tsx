import type { GetUserStatsResponse } from "@repo/api-schema"

import type { DetailedAnalytics as DetailedAnalyticsData } from "@/features/learning-record/detailed-analytics"

import { DetailedAnalyticsBody } from "./DetailedAnalyticsBody"
import { DetailedAnalyticsTeaser } from "./DetailedAnalyticsTeaser"
import { TypeAccuracy } from "./TypeAccuracy"

/**
 * 「詳しい分析」の区画。設問の種類別の正答率（どのプランでも出す）の下に、技術タグ別の正答率・読む速さの推移・間違えたままの設問を出す。
 * api が詳しい分析を見られないと返したら、api が返した見本をぼかして Pro の案内を重ね、分析を読めなかったら（analytics が null）そのことを出す
 */
export function DetailedAnalytics({
  analytics,
  typeAccuracy,
  weakestQuestionType,
}: {
  analytics: DetailedAnalyticsData | null
  typeAccuracy: GetUserStatsResponse["type_accuracy"]
  weakestQuestionType: GetUserStatsResponse["weakest_question_type"]
}) {
  return (
    <section aria-labelledby="detailed-analytics-heading">
      <h2 className="text-base font-semibold text-fg" id="detailed-analytics-heading">詳しい分析</h2>
      <div className="mt-4">
        <TypeAccuracy typeAccuracy={typeAccuracy} weakestQuestionType={weakestQuestionType} />
      </div>
      <div className="mt-8">
        {analytics === null && <p className="text-sm text-fg-muted">技術タグ別の正答率・読む速さ・間違えた設問を読み込めませんでした。ページを開き直してください。</p>}
        {analytics?.can_see_detailed_analytics === true && <DetailedAnalyticsBody isLinked analytics={analytics} />}
        {analytics?.can_see_detailed_analytics === false && (
          <DetailedAnalyticsTeaser>
            <DetailedAnalyticsBody analytics={analytics} isLinked={false} />
          </DetailedAnalyticsTeaser>
        )}
      </div>
    </section>
  )
}
