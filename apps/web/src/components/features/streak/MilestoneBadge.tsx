import { ENGRAVED_CLASS, FACE_LIGHT_CLASS } from "@/components/ui/pressable-class-name"
import { hasLongMilestoneNumber } from "@/features/streak/streak-rewards"
import { defineClassNames } from "@/libs/class-names"

/**
 * コインの面。黄緑の面に白の光を重ね、縁の内側を濃い黄緑で囲んで浮き彫りに見せ、下に 5px の厚みを出す
 */
export const MILESTONE_BADGE_FACE_CLASS = defineClassNames(`grid place-items-center overflow-hidden rounded-full bg-primary ${FACE_LIGHT_CLASS.bright} text-on-primary shadow-[0_5px_0_var(--color-primary-deep),inset_0_0_0_5px_var(--color-primary-deep),inset_0_7px_0_rgb(255_255_255/0.35)]`)

/**
 * 取った節目のコイン。強制カラー（forced-colors）では面の色と影が消えるので、実線の枠で丸の形を出し、まだ取っていない節目の点線の枠と見分ける
 */
const ACHIEVED_FACE_CLASS = defineClassNames(`${MILESTONE_BADGE_FACE_CLASS} forced-colors:border-2 forced-colors:border-[Highlight]`)

/**
 * 床に立つコインの足元の影。中心ほど濃い黒の楕円で、大きさと位置は使う側で決める
 */
export const MILESTONE_BADGE_FLOOR_SHADOW_CLASS = defineClassNames("rounded-full bg-[radial-gradient(closest-side,rgb(0_0_0/0.6),transparent)]")

/**
 * まだ取っていない節目の、コインを置く場所。地に彫り込んだ丸を点線で囲み、節目の数を薄く出す
 */
const LOCKED_FACE_CLASS = defineClassNames(`grid place-items-center overflow-hidden rounded-full border-2 border-dashed border-line-strong ${ENGRAVED_CLASS} text-fg-faint`)

/**
 * 数の字の大きさ（面の幅に対する割合）。3 桁の節目は 2 桁までより小さくして面の縁に掛からないようにする
 */
const NUMBER_SIZE_CLASS = defineClassNames({
  long: "text-[30cqi]",
  short: "text-[40cqi]",
})

/**
 * 連続日数の節目のバッジ（厚みのあるコイン）を正面から見た形で描く。面に節目の日数と「日」を出し、3D の変形は使わない。
 * isAchieved が false なら、コインの代わりに、まだ取っていない節目のコインを置く場所を同じ大きさで描く。
 * 大きさと位置は className で決め、数の字は面の幅に合わせて大きさが変わる
 */
export function MilestoneBadge({ className, isAchieved = true, milestone }: { className: string, isAchieved?: boolean, milestone: number }) {
  return (
    <span className={`@container ${isAchieved ? ACHIEVED_FACE_CLASS : LOCKED_FACE_CLASS} ${className}`}>
      <span className="grid justify-items-center leading-none">
        <span className={`font-display font-extrabold tabular-nums ${NUMBER_SIZE_CLASS[hasLongMilestoneNumber(milestone) ? "long" : "short"]}`}>{milestone}</span>
        {/**
          * 小さなコインでも「日」を読めるよう、9px より小さくしない
          */}
        <span className="mt-0.5 text-[length:max(11cqi,9px)] font-bold">日</span>
      </span>
    </span>
  )
}
