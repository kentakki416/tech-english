import type { ReactNode } from "react"

import { ButtonLink } from "@/components/ui/Button"
import { MotionSettingLumi } from "@/components/ui/MotionSettingLumi"
import { Panel } from "@/components/ui/Panel"
import type { HomePrimaryAction } from "@/features/home/home-state"

/**
 * 見える章が無いとき（文法の章が 1 つも公開されていない）のボードの場所。本を読むルミと primaryAction の見出し・説明を出し、
 * 行き止まりにせず、主要ボタンで読みたい記事を選びに行けるようにする。1024px 未満では footer を下に出す
 */
export function PathBoardEmpty({ footer, primaryAction }: { footer?: ReactNode, primaryAction: HomePrimaryAction }) {
  return (
    <Panel className="mx-auto w-full max-w-[480px] overflow-hidden">
      {/**
        * 640px 未満はルミを小さくして詰め、375×667 でも主要ボタンを下のタブの上に入れる
        */}
      <div className="flex flex-col items-center gap-3 text-center sm:py-3">
        {/**
          * 本を読むポーズで「準備している」を前向きに見せる（考えるポーズの疑問符は「分からない」に見えるため）
          */}
        <MotionSettingLumi isEager className="size-16 sm:size-20" pose="read" size={80} />
        <h2 className="text-base font-bold text-fg">{primaryAction.heading}</h2>
        <p className="text-sm text-balance text-fg-muted [word-break:auto-phrase]">{primaryAction.caption}</p>
        <div className="mt-2 w-full max-w-xs">
          <ButtonLink isBlock href={primaryAction.href} size="lg">{primaryAction.label}</ButtonLink>
        </div>
      </div>
      {footer && <div className="-mx-5 mt-5 -mb-5 lg:hidden">{footer}</div>}
    </Panel>
  )
}
