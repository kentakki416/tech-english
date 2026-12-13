import { Fragment } from "react"

import {
  buildForecastTimeline,
  describeForecastTarget,
  listForecastHeadlinePhrases,
  listForecastUnitsToShow,
  type PathForecast,
} from "@/features/learning-record/learning-progress"
import { formatDayLabel, formatMonthSlashDay } from "@/libs/format"

/**
 * 見通しの帯。左端に今日、ユニットが終わる見込みの日に番号の丸、目標日に縦の線と「目標日」の文字を置く。読み上げは下の一覧に任せる
 */
function ForecastTimelineBand({ forecast, today }: { forecast: PathForecast, today: string }) {
  const timeline = buildForecastTimeline(forecast, today)
  if (timeline === null) return null
  return (
    <div aria-hidden className="mt-4 px-3">
      <div className="relative h-6">
        {timeline.targetPercent !== null && (
          /**
           * 端の近くでは文字が帯の外にはみ出さないよう、中心を端から文字の幅の半分より内に留める
           */
          <span className="absolute bottom-0 -translate-x-1/2 text-[11px] font-bold whitespace-nowrap text-select" style={{ left: `clamp(1.25rem, ${timeline.targetPercent}%, calc(100% - 1.25rem))` }}>
            目標日
          </span>
        )}
      </div>
      <div className="relative mt-1 h-2 rounded-full bg-raised">
        {timeline.targetPercent !== null && (
          <span className="absolute -top-2 h-6 w-0.5 -translate-x-1/2 rounded-full bg-select" style={{ left: `${timeline.targetPercent}%` }} />
        )}
        <span className="absolute top-1/2 left-0 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-fg bg-surface" />
        {timeline.markers.map(marker => (
          <span
            key={marker.unitNumber}
            className="absolute top-1/2 grid size-6 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-primary font-display ring-2 ring-surface text-[11px] font-extrabold text-on-primary tabular-nums"
            style={{ left: `${marker.percent}%` }}
          >
            {marker.unitNumber}
          </span>
        ))}
      </div>
      <div className="mt-3 flex justify-between text-[11px] text-fg-faint tabular-nums">
        <span>今日 {formatMonthSlashDay(today)}</span>
        <span>{formatMonthSlashDay(timeline.endDate)}</span>
      </div>
    </div>
  )
}

/**
 * 学習パスの見通しを出す。予定が無ければ予定を決めると出ることを伝える。予定があれば、1 行の文（「予定どおりに学ぶと ユニット 2 は 12/16 ごろ」）と目標日に対する見込み、
 * 今日から目標日までの帯にユニットが終わる日の目盛り、ユニットごとの終わる見込みの日の一覧を出す
 */
export function PathForecastPanel({ forecast, today }: { forecast: PathForecast | null, today: string }) {
  if (forecast === null) {
    return (
      <section aria-labelledby="path-forecast-heading">
        <h2 className="text-base font-semibold text-fg" id="path-forecast-heading">パスの見通し</h2>
        <p className="mt-2 text-sm text-fg-muted">予定（1 日の分数と曜日）を決めると、このペースでいつどのユニットまで進むかが出ます。</p>
      </section>
    )
  }
  const targetMessage = describeForecastTarget(forecast, today)
  const units = listForecastUnitsToShow(forecast)

  return (
    <section aria-labelledby="path-forecast-heading">
      <h2 className="text-base font-semibold text-fg" id="path-forecast-heading">パスの見通し</h2>
      {/**
        * 「ユニット」と番号の間などで改行しないよう、文節の間でだけ改行する
        */}
      <p className="mt-3 font-display text-xl font-extrabold text-balance text-fg">
        {listForecastHeadlinePhrases(forecast).map((phrase, index) => (
          <Fragment key={phrase}>
            {index > 0 && " "}
            <span className="whitespace-nowrap">{phrase}</span>
          </Fragment>
        ))}
      </p>
      {targetMessage && <p className="mt-1 text-sm text-fg-muted">{targetMessage}</p>}
      <ForecastTimelineBand forecast={forecast} today={today} />
      {units.length > 0 && (
        <ol className="mt-4 divide-y divide-line border-y border-line text-sm">
          {units.map(unit => (
            <li key={unit.unit_number} className="flex items-baseline justify-between gap-3 py-2">
              <span className="min-w-0">
                <span className="font-display font-bold text-fg tabular-nums">ユニット {unit.unit_number}</span>
                <span className="ml-2 text-fg-muted">{unit.title}</span>
                {unit.unit_number === forecast.target_unit_number && (
                  <span className="ml-2 rounded-full bg-select-wash px-2 py-0.5 text-[11px] font-bold text-select">目標日まで</span>
                )}
              </span>
              <span className="shrink-0 text-fg tabular-nums">{formatDayLabel(unit.completion_date)}ごろ</span>
            </li>
          ))}
        </ol>
      )}
      <p className="mt-2 text-[11px] text-fg-faint">
        予定の 1 日 {forecast.daily_minutes} 分を、残りのマスの目安の時間に当てたときの見込みです。
        {forecast.units.length > 0 && forecast.locked_unit_count > 0 && ` Pro のプランで進める ${forecast.locked_unit_count} ユニットは、見通しに入れていません。`}
      </p>
    </section>
  )
}
