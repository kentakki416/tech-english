import { Suspense } from "react"

import { Wordmark } from "@/components/ui/Wordmark"

import { NavLinks } from "./NavLinks"
import { NavStatus } from "./NavStatus"

/**
 * 取得の間は、取得後と同じ大きさの空の場所を置き、ナビの中の物を動かさない。
 * サイドバーの高さは、1024px 未満は連続学習日数（24px）・間（12px）・アバター（44px）を縦に、1024px 以上は横に並べた高さ
 */
const SIDE_STATUS_PLACEHOLDER = <div aria-hidden className="h-20 lg:h-11" />

const TOP_STATUS_PLACEHOLDER = <div aria-hidden className="h-11 w-28" />

/**
 * 1024px 以上は左のサイドバー、640〜1023px はアイコンだけのサイドバー、640px 未満は上の細いバーと下のタブ。
 * 枠は待たずに描き、API を待つのは連続学習日数とアバターだけにする（枠ごと待つと、本文の読み込み中の表示も出なくなる）
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh sm:pl-[72px] lg:pl-60">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[72px] flex-col border-r border-line bg-canvas/80 px-3 py-4 backdrop-blur-md sm:flex lg:w-60">
        <div className="flex h-11 items-center justify-center lg:justify-start lg:px-3">
          <Wordmark isTextHiddenBelowLg />
        </div>
        <nav aria-label="メイン" className="mt-6">
          <NavLinks layout="side" />
        </nav>
        <div className="mt-auto">
          <Suspense fallback={SIDE_STATUS_PLACEHOLDER}>
            <NavStatus layout="side" />
          </Suspense>
        </div>
      </aside>
      <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-line bg-canvas/70 px-4 backdrop-blur-md sm:hidden">
        <Wordmark />
        <div className="ml-auto">
          <Suspense fallback={TOP_STATUS_PLACEHOLDER}>
            <NavStatus layout="top" />
          </Suspense>
        </div>
      </header>
      <div className="pb-[calc(56px+env(safe-area-inset-bottom))] sm:pb-0">{children}</div>
      <nav aria-label="メイン" className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md sm:hidden">
        <NavLinks layout="bottom" />
      </nav>
    </div>
  )
}
