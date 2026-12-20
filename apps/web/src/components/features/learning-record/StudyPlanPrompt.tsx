import Link from "next/link"

import { buildButtonClassName } from "@/components/ui/button-class-name"
import { MotionSettingLumi } from "@/components/ui/MotionSettingLumi"

/**
 * 予定を立てていない人に、1 日の分数と曜日を決めるよう促すカードを出す。「予定を決める」で href へ進む。
 * 見出しの階層は置く場所に合わせて HeadingTag で選ぶ。isCompact なら、ホームの今日の記録の中に収まる小さな形にする
 */
export function StudyPlanPrompt({ HeadingTag = "h2", href, isCompact = false }: { HeadingTag?: "h2" | "h3", href: string, isCompact?: boolean }) {
  return (
    <div className={`flex items-start rounded-card border border-line bg-raised ${isCompact ? "gap-3 p-4" : "gap-4 p-5 sm:items-center sm:gap-5"}`}>
      {/**
        * 小さな形のルミは 48px なので、48px 以下は動かさない決まりに従って静止画にする
        */}
      <MotionSettingLumi className={isCompact ? "size-12" : "size-16 sm:size-20"} isAnimated={!isCompact} pose="point" size={80} />
      <div className="min-w-0 flex-1">
        <HeadingTag className={`font-bold text-balance text-fg [word-break:auto-phrase] ${isCompact ? "text-sm" : "text-base"}`}>1 日の分数と曜日を決めましょう</HeadingTag>
        <p className={`mt-1 text-fg-muted ${isCompact ? "text-xs leading-relaxed" : "text-sm"}`}>
          予定を決めると、今週の予定と実績・今日の目安・週のミッションが出ます。1 分ほどで決められます。
        </p>
        <Link className={`${buildButtonClassName({ size: "sm", variant: "secondary" })} mt-3`} href={href}>予定を決める</Link>
      </div>
    </div>
  )
}
