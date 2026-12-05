import { defineClassNames } from "@/libs/class-names"

/**
 * 角丸は className ではなく radius で選ぶ。className に rounded-* を足すと、部品の既定の角丸と同じ性質を 2 つのクラスで決め、どちらが効くか読めないため
 */
type SkeletonRadius = "card" | "control" | "full" | "md" | "xl"

const RADIUS_CLASS: Record<SkeletonRadius, string> = defineClassNames({
  card: "rounded-card",
  control: "rounded-control",
  full: "rounded-full",
  md: "rounded-md",
  xl: "rounded-xl",
})

/**
 * 読み込み中の灰色の箱。読み上げは LoadingStatus に任せるので、箱は読ませない。
 * 箱は block なので、flex の子でない箱に margin を付けると、上下の隣の要素の margin と重なって読み込み後より詰まる。
 * 読み込み後のリンクやボタン（inline の要素）が上下に行の余白や厚みを持つ分は、flex の子でなければ包みの padding で取る
 */
export function Skeleton({ className, isOnPaper = false, radius = "md" }: { className: string, isOnPaper?: boolean, radius?: SkeletonRadius }) {
  return <span aria-hidden className={`block motion-safe:animate-pulse ${isOnPaper ? "bg-paper-edge/70" : "bg-raised"} ${RADIUS_CLASS[radius]} ${className}`} />
}

export function LoadingStatus() {
  return <p className="sr-only" role="status">読み込んでいます</p>
}
