import Link from "next/link"
import type { ReactNode } from "react"

import { ButtonLink } from "@/components/ui/Button"
import { MotionSettingLumi } from "@/components/ui/MotionSettingLumi"
import { Panel } from "@/components/ui/Panel"
import type { HomePrimaryAction } from "@/features/home/home-state"

/**
 * 学習パスを読み込めなかったときのボードの場所。読み込めなかったことと開き直すリンクを出し、primaryAction の主要ボタン（おすすめの 1 問）で学習を続けられるようにする。
 * 1024px 未満では footer を下に出す
 */
export function PathBoardUnavailable({ footer, primaryAction }: { footer?: ReactNode, primaryAction: HomePrimaryAction }) {
  return (
    <Panel className="mx-auto w-full max-w-[480px] overflow-hidden">
      {/**
        * 640px 未満はルミを小さくして詰め、375×667 でも主要ボタンを下のタブの上に入れる
        */}
      <div className="flex flex-col items-center justify-center gap-3 text-center sm:min-h-72 sm:gap-4">
        <MotionSettingLumi isEager className="size-16 sm:size-24" pose="think" size={96} />
        <h2 className="text-base font-semibold text-fg">学習パスを読み込めませんでした</h2>
        <p className="max-w-sm text-sm leading-relaxed text-fg-muted">
          時間をおいて
          <Link className="mx-0.5 font-medium text-fg underline decoration-line-strong underline-offset-4 hover:decoration-fg" href="/">開き直して</Link>
          ください。下のボタンから学習は続けられます。
        </p>
        <div className="w-full max-w-xs">
          <ButtonLink isBlock href={primaryAction.href} size="lg">{primaryAction.label}</ButtonLink>
          <p className="mt-2 text-xs text-fg-muted">{primaryAction.caption}</p>
        </div>
      </div>
      {footer && <div className="-mx-5 mt-5 -mb-5 lg:hidden">{footer}</div>}
    </Panel>
  )
}
