import { RescuePips, type StreakRescueCount } from "@/components/features/streak/RescuePips"
import { ProgressBar } from "@/components/ui/ProgressBar"
import {
  describeWeeklyMissionItem,
  describeWeeklyMissionReward,
  isWeeklyMissionItemReached,
  type WeeklyMission,
  type WeeklyMissionItem,
} from "@/features/weekly-mission/weekly-mission"

/**
 * 課題 1 つの行。1 行目に届いた印（✓）と課題の文、2 行目に進みの棒と「1 / 2」を出す。届いた行は文を濃くし、読み上げに「（達成）」を足す
 */
function WeeklyMissionItemRow({ item }: { item: WeeklyMissionItem }) {
  const text = describeWeeklyMissionItem(item)
  const isReached = isWeeklyMissionItemReached(item)

  return (
    <li>
      <p className={`flex items-center gap-1.5 ${isReached ? "text-fg" : "text-fg-muted"}`}>
        {/**
          * まだの行も印の幅を空け、文の左端を届いた行とそろえる
          */}
        <span aria-hidden className="w-3.5 shrink-0 font-bold text-primary">{isReached ? "✓" : ""}</span>
        {text}
        {isReached && <span className="sr-only">（達成）</span>}
      </p>
      <div className="mt-1 flex items-center gap-3 pl-5">
        <ProgressBar className="flex-1" label={text} size="sm" value={item.progress / Math.max(item.target, 1)} />
        {/**
          * 数の幅をそろえ、行ごとの棒の右端を合わせる
          */}
        <span className="min-w-14 shrink-0 text-right text-fg tabular-nums">{item.progress} / {item.target}</span>
      </div>
    </li>
  )
}

/**
 * 今日のパネルの今週のミッションの行の値（dd）。ご褒美の札（藤色の小さな札）と、課題ごとの行を出す
 */
export function WeeklyMissionValue({ mission, rescues }: { mission: WeeklyMission, rescues: StreakRescueCount }) {
  return (
    <>
      <dd className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-select-wash px-2 py-0.5 text-xs font-bold text-select">
        <RescuePips available={1} max={1} />
        {describeWeeklyMissionReward({ mission, rescuesAvailable: rescues.available, rescuesMax: rescues.max })}
      </dd>
      <dd className="basis-full">
        <ul className="flex flex-col gap-3 pb-1">
          {mission.missions.map(item => <WeeklyMissionItemRow key={item.kind} item={item} />)}
        </ul>
      </dd>
    </>
  )
}
