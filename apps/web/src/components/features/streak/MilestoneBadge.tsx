import { FACE_LIGHT_CLASS } from "@/components/ui/pressable-class-name"
import { hasLongMilestoneNumber } from "@/features/streak/streak-rewards"
import { defineClassNames } from "@/libs/class-names"

/**
 * コインの面。黄緑の面に白の光を重ね、縁の内側を濃い黄緑で囲んで浮き彫りに見せ、下に 5px の厚みを出す
 */
export const MILESTONE_BADGE_FACE_CLASS = defineClassNames(`grid place-items-center overflow-hidden rounded-full bg-primary ${FACE_LIGHT_CLASS.bright} text-on-primary shadow-[0_5px_0_var(--color-primary-deep),inset_0_0_0_5px_var(--color-primary-deep),inset_0_7px_0_rgb(255_255_255/0.35)]`)

/**
 * 数の字の大きさ（面の幅に対する割合）。3 桁の節目は 2 桁までより小さくして面の縁に掛からないようにする
 */
const NUMBER_SIZE_CLASS = defineClassNames({
  long: "text-[30cqi]",
  short: "text-[40cqi]",
})

/**
 * 連続日数の節目のバッジ（厚みのあるコイン）を正面から見た形で描く。面に節目の日数と「日」を出し、3D の変形は使わない。
 * 大きさと位置は className で決め、数の字は面の幅に合わせて大きさが変わる
 */
export function MilestoneBadge({ className, milestone }: { className: string, milestone: number }) {
  return (
    <span className={`@container ${MILESTONE_BADGE_FACE_CLASS} ${className}`}>
      <span className="grid justify-items-center leading-none">
        <span className={`font-display font-extrabold tabular-nums ${NUMBER_SIZE_CLASS[hasLongMilestoneNumber(milestone) ? "long" : "short"]}`}>{milestone}</span>
        <span className="mt-0.5 text-[11cqi] font-bold">日</span>
      </span>
    </span>
  )
}
