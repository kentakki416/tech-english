import { Suspense } from "react"

import { LEGAL_FOOTER_HEIGHT_CLASS, LegalFooter } from "@/components/features/legal/LegalFooter"
import { Wordmark } from "@/components/ui/Wordmark"
import { isDesignGalleryEnabled } from "@/features/design-gallery/design-gallery-visibility"
import { BOTTOM_NAV_BAR_ID, TOP_NAV_BAR_ID } from "@/libs/nav-bars"
import { PAGE_TRANSITION_NAV_NAMES } from "@/libs/page-transition"

import { AppShellFrame } from "./AppShellFrame"
import { NavLinks } from "./NavLinks"
import { NavStatus, NavStatusPlaceholder } from "./NavStatus"

/**
 * アプリの枠として、ナビ（ロゴ・連続学習日数と XP・学習の入口のリンク・アバター）と本文（children）と、その下に法務のフッターを出す（本文に `data-hides-legal-footer` の印がある読み込み中は出さない）。
 * 1024px 以上は左のサイドバー、640〜1023px はアイコンだけのサイドバー、640px 未満は上の細いバーと下のタブにし、
 * 1024px 以上でも isCompactNavPath のページではアイコンだけのサイドバーにする。連続学習日数とアバターは、読み込む間は取得後と同じ大きさの空の場所を出す
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  // 枠は待たずに描き、API を待つのは連続学習日数とアバターだけにする（枠ごと待つと、本文の読み込み中の表示も出なくなる）。
  // AppShell は Server Component で今のパスを知らないので、パスを見る外枠だけを Client の AppShellFrame にする（children は Server のまま）。
  // 文字つきに広げるクラスは `nav-wide:` で書く。640px 未満のバーの高さは `--nav-bar-h` の 1 か所で決め、バーの高さに合わせる部品と余白はどれもこの変数を読む
  return (
    <AppShellFrame className="min-h-dvh [--nav-bar-h:3.5rem] sm:pl-[72px] nav-wide:pl-60">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[72px] flex-col border-r border-line bg-canvas/80 px-3 py-4 backdrop-blur-md sm:flex nav-wide:w-60" style={{ viewTransitionName: PAGE_TRANSITION_NAV_NAMES.side }}>
        <div className="flex h-11 shrink-0 items-center justify-center nav-wide:justify-start nav-wide:px-3">
          <Wordmark isTextHiddenInIconNav />
        </div>
        {/*
          * サイドバーを広げたときは、連続学習日数と XP を左下より目に入るロゴの下に出す。アイコンだけのときは下の NavStatus に出すので、
          * こちらは display: none にして読み上げで 2 回読ませない
          */}
        <div className="mt-4 hidden shrink-0 px-1 nav-wide:block">
          <Suspense fallback={<NavStatusPlaceholder layout="side-header" />}>
            <NavStatus layout="side-header" />
          </Suspense>
        </div>
        {/*
          * 高さの低い画面（スマホの横向き）でもアバター（設定とログアウトの入口）を隠さないよう、項目の場所だけをスクロールさせる。
          * スクロールの枠でフォーカスの輪が切れないよう、内側に余白を取る
          */}
        <nav aria-label="メイン" className="-mx-1 mt-5 min-h-0 flex-1 overflow-y-auto p-1">
          <NavLinks isDesignGalleryShown={isDesignGalleryEnabled()} layout="side" />
        </nav>
        <div className="mt-3 shrink-0">
          <Suspense fallback={<NavStatusPlaceholder layout="side" />}>
            <NavStatus layout="side" />
          </Suspense>
        </div>
      </aside>
      <header className="sticky top-0 z-30 flex h-(--nav-bar-h) items-center gap-3 border-b border-line bg-canvas/70 px-4 backdrop-blur-md sm:hidden" id={TOP_NAV_BAR_ID} style={{ viewTransitionName: PAGE_TRANSITION_NAV_NAMES.top }}>
        {/* 右の連続学習日数と XP は桁で幅が変わり、ロゴの文字を出すと狭い幅で「tech- / english」と折れるので、幅に依らずロゴは印だけにする */}
        <Wordmark isTextHidden />
        <div className="ml-auto">
          <Suspense fallback={<NavStatusPlaceholder layout="top" />}>
            <NavStatus layout="top" />
          </Suspense>
        </div>
      </header>
      {/*
        * 上下のバーは、Tab で移った要素を画面に入れるときの計算に入らないので、本文の要素にだけバーの高さの scroll-margin を付ける
        * （輪の外側の 4px と、下のタブの上の線の 1px も足す）。html の scroll-padding にすると上のバーの中のアバターにも効き、
        * フォーカスを戻すたびにページが上に飛ぶ。
        * 下のタブの上に張り付いた主要ボタンの区画も同じく計算に入らないので、その区画の高さ（`--bottom-action-bar-h`。既定 0）も下の scroll-margin に足す。
        * 上のバーの下に張り付いた区画の高さ（`--top-sticky-bar-h`。既定 0）も上の scroll-margin に足す。
        * 本文が短い画面でもフッターを画面の下に置くよう、640px 未満は上のバーを除いた高さを最小にする。
        * 読み込み中にフッターを隠すのは、骨組みと中身で本文の高さが違う（一覧の行の数や区画の有無は取得するまで分からない）と、中身に替わるときに
        * 画面に入っているフッターが動き、位置のずれ（CLS）になるため
        */}
      <div className={`flex min-h-[calc(100dvh-var(--nav-bar-h))] flex-col [&:has([data-hides-legal-footer])>footer]:hidden ${LEGAL_FOOTER_HEIGHT_CLASS} pb-[calc(var(--nav-bar-h)+env(safe-area-inset-bottom))] max-sm:**:scroll-mt-[calc(var(--nav-bar-h)+var(--top-sticky-bar-h,0px)+4px)] max-sm:**:scroll-mb-[calc(var(--nav-bar-h)+var(--bottom-action-bar-h,0px)+5px+env(safe-area-inset-bottom))] sm:min-h-dvh sm:pb-0`}>
        {/* 画面の `mx-auto` の幅を、flex の子として内容の幅に縮めないよう、ブロックの箱で包む */}
        <div className="flex-1">{children}</div>
        <LegalFooter />
      </div>
      {/* 下のタブは学習の 5 つの入口だけにし、デザインの見本は出さない。項目を足すと 375px で 1 つずつの幅が狭まるため */}
      <nav aria-label="メイン" className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md sm:hidden" id={BOTTOM_NAV_BAR_ID} style={{ viewTransitionName: PAGE_TRANSITION_NAV_NAMES.bottom }}>
        <NavLinks layout="bottom" />
      </nav>
    </AppShellFrame>
  )
}
