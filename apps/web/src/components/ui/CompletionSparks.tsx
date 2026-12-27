import type { CSSProperties } from "react"

import { defineClassNames } from "@/libs/class-names"

type CompletionSparkSize = "md" | "sm"

/**
 * 粒の大きさと、粒の中心を置いた要素の中心に合わせるずらし（粒の大きさの半分）
 */
const SPARK_SIZE_CLASS: Record<CompletionSparkSize, string> = defineClassNames({
  md: "mt-[-3px] ml-[-3px] size-1.5",
  sm: "-mt-0.5 -ml-0.5 size-1",
})

/**
 * 黄緑と藤色を交互に並べた 6 つの粒。x・y は飛ぶ距離に掛ける向き（60 度ずつ）
 */
const SPARKS = [
  { color: "bg-primary", x: 0, y: -1 },
  { color: "bg-select", x: 0.866, y: -0.5 },
  { color: "bg-primary", x: 0.866, y: 0.5 },
  { color: "bg-select", x: 0, y: 1 },
  { color: "bg-primary", x: -0.866, y: 0.5 },
  { color: "bg-select", x: -0.866, y: -0.5 },
]

/**
 * 終えた瞬間の光の粒を、置いた要素（relative などで位置の基準にした要素）の中心から 6 方向へ distance だけ散らす。
 * 粒は少し待ってから飛んで消え、動きを減らす設定では出さない。読み上げない
 */
export function CompletionSparks({ distance, size }: { distance: string, size: CompletionSparkSize }) {
  return (
    <>
      {SPARKS.map(spark => (
        <span
          key={`${spark.x},${spark.y}`}
          aria-hidden
          className={`absolute top-1/2 left-1/2 rounded-full opacity-0 ${SPARK_SIZE_CLASS[size]} ${spark.color} motion-safe:animate-completion-spark`}
          style={{ "--spark-x": `calc(${distance} * ${spark.x})`, "--spark-y": `calc(${distance} * ${spark.y})` } as CSSProperties}
        />
      ))}
    </>
  )
}
