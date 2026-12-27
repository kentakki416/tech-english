import { FireflyCage } from "@/components/features/path/FireflyCage"
import { ProgressBar } from "@/components/ui/ProgressBar"
import type { LearningPathUnit } from "@/features/path/path-labels"

/**
 * ユニットの帯の進みのバー。埋まったマスの数の割合で伸ばし、右端の受け皿に閉じた蛍籠を置く
 */
export function PathUnitProgressBar({
  className = "",
  completedTileCount,
  isCelebrating,
  unit,
}: {
  className?: string
  completedTileCount: number
  /**
   * ユニットを終えた演出の間、受け皿から光の粒を散らす
   */
  isCelebrating: boolean
  unit: LearningPathUnit
}) {
  const tileCount = unit.tiles.length

  return (
    <ProgressBar
      className={className}
      goal={{ icon: <FireflyCage className="-translate-y-px" state="closed" />, isBursting: isCelebrating }}
      label={`ユニット ${unit.order} の進み具合`}
      size="sm"
      value={completedTileCount / Math.max(tileCount, 1)}
    />
  )
}
