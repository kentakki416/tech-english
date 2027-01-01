import { CompletionSparks } from "@/components/ui/CompletionSparks"
import { MotionSettingLumi } from "@/components/ui/MotionSettingLumi"
import type { CompletionMotion, LumiReactionContent } from "@/features/learning-reward/completion-reaction"
import { LUMI_GROUND_RATIO } from "@/features/path/path-layout"
import { defineClassNames } from "@/libs/class-names"

const REACTION_ORIGIN_STYLE = { transformOrigin: `50% ${LUMI_GROUND_RATIO * 100}%` }

const REACTION_CLASS: Record<CompletionMotion, string> = defineClassNames({
  celebrate: "motion-safe:animate-completion-hop-twice",
  cheer: "motion-safe:animate-completion-hop-once",
  encourage: "motion-safe:animate-completion-tilt-nod",
})

/**
 * 問題を解いた後のルミの反応を出す。celebrate は 2 回跳ねて光の粒を散らし、cheer は 1 回跳ね、encourage は困った顔からやる気の顔に替えてかしげてうなずく
 */
export function LumiReaction({
  className = "",
  isAnimated,
  reaction,
}: {
  /**
   * 外の要素（大きさと位置を決める要素）に足すクラス
   */
  className?: string
  /**
   * false なら絵の中の動き（まばたきなど）も止めた静止画にする
   */
  isAnimated: boolean
  reaction: LumiReactionContent
}) {
  return (
    <div className={`relative mx-auto size-28 shrink-0 motion-safe:animate-completion-pop sm:size-32 ${className}`}>
      <span aria-hidden className="absolute inset-x-[18%] bottom-0 h-[12%] rounded-full bg-[radial-gradient(closest-side,color-mix(in_srgb,var(--color-primary)_22%,transparent),transparent)]" />
      {/*
        * 出る動き（拡大と不透明度）は外の要素、反応（跳ねる・かしげる・うなずく）はこの内の要素にかけ、絵の中の動き（まばたきなど）とぶつけない。
        * 足元（絵の接地の基準）を支点にかしげる
        */}
      <div className={`relative size-full ${REACTION_CLASS[reaction.motion]}`} style={REACTION_ORIGIN_STYLE}>
        {/*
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
      {reaction.motion === "celebrate" && <CompletionSparks distance="64px" size="md" />}
    </div>
  )
}
