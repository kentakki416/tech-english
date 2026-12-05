import { defineClassNames } from "@/libs/class-names"

/**
 * 角丸は className ではなく radius で選ぶ。className に rounded-* を足すと、部品の既定の角丸と同じ性質を 2 つのクラスで決め、どちらが効くか読めないため
 */
type SkeletonRadius = "card" | "control" | "full" | "lg" | "md" | "xl"

const RADIUS_CLASS: Record<SkeletonRadius, string> = defineClassNames({
  card: "rounded-card",
  control: "rounded-control",
  full: "rounded-full",
  lg: "rounded-lg",
  md: "rounded-md",
  xl: "rounded-xl",
})

/**
 * 読み込み中の灰色の箱。読み上げは LoadingStatus に任せるので、箱は読ませない。
 * 読み込み後の要素がリンクやボタン（inline の要素）で上下に行の余白や厚みを持つときは、その分を箱の margin ではなく包みの padding で取る。
 * 箱は block なので、margin が隣の要素の margin と重なり、読み込み後より詰まるため
 */
export function Skeleton({ className, radius = "md" }: { className: string, radius?: SkeletonRadius }) {
  return <span aria-hidden className={`block bg-raised motion-safe:animate-pulse ${RADIUS_CLASS[radius]} ${className}`} />
}

export function LoadingStatus() {
  return <p className="sr-only" role="status">読み込んでいます</p>
}
