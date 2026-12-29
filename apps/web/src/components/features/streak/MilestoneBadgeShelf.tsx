import type { GetUserStatsResponse } from "@repo/api-schema"

import { describeMilestoneShelfItem } from "@/features/streak/streak-rewards"

import { MilestoneBadge } from "./MilestoneBadge"

/**
 * 連続日数の節目のバッジを 1 枚の棚板に横に並べる。取った節目は厚みのあるコイン（止まった形）と「達成」、まだの節目はコインを置く場所と「あと N 日」を出す。
 * 節目が 1 つも無ければ（古い api の返事）何も出さない
 */
export function MilestoneBadgeShelf({ milestones }: { milestones: GetUserStatsResponse["streak"]["milestones"] }) {
  if (milestones.length === 0) return null

  return (
    <section aria-labelledby="milestone-shelf-heading" className="p-5">
      <h2 className="text-sm text-fg-muted" id="milestone-shelf-heading">節目のバッジ</h2>
      <div className="relative mt-4">
        {/**
          * 棚板は 60px（size-15）のコインの下の 10px の後ろに置き、コインが板の上に立って見えるようにする。コインの大きさを変えたら top も直す
          */}
        <span aria-hidden className="absolute -inset-x-1 top-12.5 h-3.5 rounded-sm border border-line bg-overlay shadow-slab" />
        <ol className="relative grid grid-cols-4 gap-1.5">
          {milestones.map((milestone) => {
            const { caption, label } = describeMilestoneShelfItem(milestone)
            return (
              <li key={milestone.days} className="flex flex-col items-center">
                <span aria-hidden>
                  <MilestoneBadge className="size-15" isAchieved={milestone.is_achieved} milestone={milestone.days} />
                </span>
                <span className="sr-only">{label}</span>
                <span aria-hidden className={`mt-5 text-xs whitespace-nowrap tabular-nums ${milestone.is_achieved ? "font-semibold text-primary" : "text-fg-muted"}`}>{caption}</span>
              </li>
            )
          })}
        </ol>
      </div>
    </section>
  )
}
