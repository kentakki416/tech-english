import { defineClassNames } from "@/libs/class-names"

/**
 * 角丸は className ではなく radius で選ぶ。className に rounded-* を足すと、部品の既定の角丸と同じ性質を 2 つのクラスで決め、どちらが効くか読めないため
 */
type SkeletonRadius = "card" | "control" | "full" | "md" | "sm" | "xl"

const RADIUS_CLASS: Record<SkeletonRadius, string> = defineClassNames({
  card: "rounded-card",
  control: "rounded-control",
  full: "rounded-full",
  md: "rounded-md",
  sm: "rounded-sm",
  xl: "rounded-xl",
})

/**
 * 読み込み中に中身の場所を取る灰色の箱を block で描き、動きを減らす設定でなければ明滅させる。isOnPaper なら紙の地に合う色にする
 */
export function Skeleton({ className, isOnPaper = false, radius = "md" }: {
  /**
   * 箱は block なので、flex の子でない箱に margin を付けると、上下の隣の要素の margin と重なって読み込み後より詰まる。
   * 読み込み後のリンクやボタン（inline の要素）が上下に行の余白や厚みを持つ分は、flex の子でなければ包みの padding で取る
   */
  className: string
  isOnPaper?: boolean
  radius?: SkeletonRadius
}) {
  /**
   * 読み上げは LoadingStatus に任せるので、箱は読ませない
   */
  return <span aria-hidden className={`block motion-safe:animate-pulse ${isOnPaper ? "bg-paper-edge/70" : "bg-raised"} ${RADIUS_CLASS[radius]} ${className}`} />
}

/**
 * 読み込み中であることを、見えない status の領域で「読み込んでいます」と読み上げる。読み込み中の間、法務のフッターを隠させる印（`data-hides-legal-footer`）も付ける
 */
export function LoadingStatus() {
  return <p data-hides-legal-footer className="sr-only" role="status">読み込んでいます</p>
}
