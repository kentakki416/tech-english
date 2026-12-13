import type { CSSProperties } from "react"

import { MotionSettingLumi } from "@/components/ui/MotionSettingLumi"
import type { CompletionMotion, LumiReactionContent } from "@/features/learning-reward/completion-reaction"
import { defineClassNames } from "@/libs/class-names"

const REACTION_CLASS: Record<CompletionMotion, string> = defineClassNames({
  celebrate: "motion-safe:animate-completion-hop-twice",
  cheer: "motion-safe:animate-completion-hop-once",
  encourage: "motion-safe:animate-completion-tilt-nod",
})

/**
 * 黄緑と藤色を交互に、6 つの光の粒を 64px 外へ散らす
 */
const SPARKS = [
  { color: "bg-primary", x: "0px", y: "-64px" },
  { color: "bg-select", x: "55px", y: "-32px" },
  { color: "bg-primary", x: "55px", y: "32px" },
  { color: "bg-select", x: "0px", y: "64px" },
  { color: "bg-primary", x: "-55px", y: "32px" },
  { color: "bg-select", x: "-55px", y: "-32px" },
]

/**
 * 問題を解いた後のルミの反応を出す。celebrate は 2 回跳ねて光の粒を散らし、cheer は 1 回跳ね、encourage は困った顔からやる気の顔に替えてかしげてうなずく
 */
export function LumiReaction({
  isAnimated,
  reaction,
}: {
  /**
   * false なら絵の中の動き（まばたきなど）も止めた静止画にする
   */
  isAnimated: boolean
  reaction: LumiReactionContent
}) {
  return (
    <div className="relative mx-auto size-28 motion-safe:animate-completion-pop sm:size-32">
      <span aria-hidden className="absolute inset-x-[18%] bottom-0 h-[12%] rounded-full bg-[radial-gradient(closest-side,color-mix(in_srgb,var(--color-primary)_22%,transparent),transparent)]" />
      {/**
        * 出る動き（拡大と不透明度）は外の要素、反応（跳ねる・かしげる・うなずく）はこの内の要素にかけ、絵の中の動き（まばたきなど）とぶつけない。
        * 足元（240 の枠の y = 208）を支点にかしげる
        */}
      <div className={`relative size-full origin-[50%_86.67%] ${REACTION_CLASS[reaction.motion]}`}>
        {/**
          * img で読む SVG の中の表情は外から替えられないので、困った顔とやる気の顔の 2 枚を重ねて同じ時計で替える。静的なスタイルではやる気の顔だけが見える。
          * 困った顔は 810ms しか見えないので静止画にし、動くルミを 1 体にする
          */}
        {reaction.motion === "encourage" ? (
          <>
            <MotionSettingLumi isEager alt="" className="absolute inset-0 size-full opacity-0 motion-safe:animate-completion-swap-out" isAnimated={false} pose="oops" size={128} />
            <MotionSettingLumi isEager alt={reaction.alt} className="absolute inset-0 size-full motion-safe:animate-completion-swap-in" isAnimated={isAnimated} pose="encourage" size={128} />
          </>
        ) : (
          <MotionSettingLumi isEager alt={reaction.alt} className="size-full" isAnimated={isAnimated} pose={reaction.motion} size={128} />
        )}
      </div>
      {reaction.motion === "celebrate" && SPARKS.map(spark => (
        <span
          key={`${spark.x}${spark.y}`}
          aria-hidden
          className={`absolute top-1/2 left-1/2 mt-[-3px] ml-[-3px] size-1.5 rounded-full opacity-0 ${spark.color} motion-safe:animate-completion-spark`}
          style={{ "--spark-x": spark.x, "--spark-y": spark.y } as CSSProperties}
        />
      ))}
    </div>
  )
}
