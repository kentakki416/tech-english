import type { GetUserStatsResponse } from "@repo/api-schema"

import { describeMilestoneShelfItem } from "@/features/streak/streak-rewards"

import { MILESTONE_BADGE_FLOOR_SHADOW_CLASS, MilestoneBadge } from "./MilestoneBadge"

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
        {/*
          * 棚板の上面（48〜68px）に 60px（size-15）のコインの厚みの下端（65px）を乗せ、コインが板の上に立って見えるようにする。コインの大きさを変えたら top と h も直す。
          * 光は上から当たるので、上面を明るく、前の面（厚み）を暗くする
          */}
        <span aria-hidden className="absolute -inset-x-1 top-12 h-5 rounded-sm border border-line-strong bg-line-strong shadow-slab [--slab-wall:var(--color-overlay)]" />
        <ol className="relative grid grid-cols-4 gap-1.5">
          {milestones.map((milestone) => {
            const { caption, label } = describeMilestoneShelfItem(milestone)
            return (
              <li key={milestone.days} className="flex flex-col items-center">
                <span aria-hidden className="relative grid justify-items-center">
                  {milestone.is_achieved && <span className={`absolute -bottom-1 h-2 w-[62px] ${MILESTONE_BADGE_FLOOR_SHADOW_CLASS}`} />}
                  <MilestoneBadge className="relative size-15" isAchieved={milestone.is_achieved} milestone={milestone.days} />
                </span>
                <span className="sr-only">{label}</span>
                {/* 360px 未満は 1 列がコイン（60px）の幅ほどになり、12px の「あと 100 日」（65px）が隣の字と重なるので、11px にしてコインの幅に収める */}
                <span aria-hidden className={`mt-5 text-xs whitespace-nowrap tabular-nums max-[360px]:text-[11px] ${milestone.is_achieved ? "font-semibold text-primary" : "text-fg-muted"}`}>{caption}</span>
              </li>
            )
          })}
        </ol>
      </div>
    </section>
  )
}
