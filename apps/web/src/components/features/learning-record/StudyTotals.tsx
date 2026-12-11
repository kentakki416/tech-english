import type { GetUserStatsResponse } from "@repo/api-schema"

import { formatStudyTime } from "@/libs/format"

/**
 * 正答率を `85%` の形の文字列にする。設問が 0 問で正答率が無い（null）ときは `—` を返す
 */
const formatAccuracy = (accuracyPercent: number | null): string => (accuracyPercent === null ? "—" : `${accuracyPercent}%`)

/**
 * 累計の解いた問題の数・挑戦した回数・学習時間・正答率を並べ、正答率にはアシストなしの正答率を添える
 */
export function StudyTotals({
  noAssist,
  totals,
}: {
  noAssist: GetUserStatsResponse["no_assist"]
  totals: GetUserStatsResponse["totals"]
}) {
  return (
    <div>
      <h2 className="text-base font-semibold text-fg">累計</h2>
      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-5">
        <div>
          <dt className="text-xs text-fg-muted">解いた問題</dt>
          <dd className="mt-1 text-2xl font-semibold text-fg tabular-nums">{totals.passage_count}</dd>
        </div>
        <div>
          <dt className="text-xs text-fg-muted">挑戦した回数</dt>
          <dd className="mt-1 text-2xl font-semibold text-fg tabular-nums">{totals.attempt_count}</dd>
        </div>
        <div>
          <dt className="text-xs text-fg-muted">学習時間</dt>
          <dd className="mt-1 text-2xl font-semibold text-fg tabular-nums">{formatStudyTime(totals.study_seconds)}</dd>
        </div>
        <div>
          <dt className="text-xs text-fg-muted">正答率</dt>
          <dd className="mt-1 text-2xl font-semibold text-fg tabular-nums">{formatAccuracy(totals.accuracy_percent)}</dd>
          <p className="mt-0.5 text-xs text-fg-faint">アシストなしでは {formatAccuracy(noAssist.accuracy_percent)}</p>
        </div>
      </dl>
    </div>
  )
}
