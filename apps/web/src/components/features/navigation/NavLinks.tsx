"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useLayoutEffect, useRef } from "react"

import { FOCUS_RING_CLASS } from "@/components/ui/focus-ring-class-name"
import { defineClassNames } from "@/libs/class-names"

import { DESIGN_GALLERY_NAV_ITEM, isNavItemActive, NAV_ITEMS } from "./nav-items"
import { NavIcon } from "./NavIcon"

type NavLinksLayout = "bottom" | "side"

const LIST_CLASS: Record<NavLinksLayout, string> = defineClassNames({
  bottom: "grid grid-cols-5",
  side: "flex flex-col gap-1",
})

/**
 * transition は色と地だけにする。`transition-colors` は outline-color も含み、フォーカスの輪が文字の色から遅れて変わるため
 */
const LINK_CLASS: Record<NavLinksLayout, string> = defineClassNames({
  bottom: "relative flex h-(--nav-bar-h) flex-col items-center justify-center gap-0.5 text-[11px] transition-[color] duration-[160ms] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus",
  side: `relative flex h-11 items-center justify-center gap-3 rounded-control px-3 text-[15px] transition-[color,background-color] duration-[160ms] ${FOCUS_RING_CLASS} nav-wide:justify-start`,
})

/**
 * 色だけで示さないよう、太字と線も付ける
 */
const ACTIVE_CLASS: Record<NavLinksLayout, string> = defineClassNames({
  bottom: "font-bold text-fg before:absolute before:inset-x-5 before:top-0 before:h-[3px] before:rounded-b-full before:bg-primary",
  side: "bg-raised font-bold text-fg before:absolute before:inset-y-2 before:left-0 before:w-[3px] before:rounded-full before:bg-primary",
})

const IDLE_CLASS: Record<NavLinksLayout, string> = defineClassNames({
  bottom: "text-fg-muted hover:text-fg",
  side: "text-fg-muted hover:bg-raised/60 hover:text-fg",
})

/**
 * アイコンだけの幅（640〜1023px）でも、項目の名前は読み上げに残す
 */
const LABEL_CLASS: Record<NavLinksLayout, string> = defineClassNames({
  bottom: "",
  side: "sr-only nav-wide:not-sr-only",
})

/**
 * ナビの項目を押したときに、移った先（今いる画面の項目なら今の画面）を上から見せる。返す関数は押した先のパスを覚え、
 * 次にパスが変わったときに 1 回だけ使って消す（押した先と違うパスへ移ったときは上へ送らない）。今いる画面の項目を押したときは、すぐ上へ送る。
 * 戻る・進む（ブラウザがスクロールの位置を戻す）とページの中のリンクでは、ナビを押していないので位置を変えない
 */
function useScrollToTopOnReachingNavTarget(pathname: string): (href: string) => void {
  const pendingHrefRef = useRef<string | null>(null)
  /**
   * Next.js の Link は、移った先の区画の先頭の要素が画面に入っていると上へ送らず、前の画面のスクロールの位置のまま開くことがある（短いページは下端で開く）ので、着いたら上へ送る。
   * ページの中の useEffect（ホームのボードを現在地へ送るなど）より先に送り、その位置を上書きしないよう、useEffect でなく useLayoutEffect にする
   */
  useLayoutEffect(() => {
    const pendingHref = pendingHrefRef.current
    pendingHrefRef.current = null
    if (pendingHref === pathname) window.scrollTo({ behavior: "instant", top: 0 })
  }, [pathname])
  /**
   * 押した先へ着く前に戻るを押し、戻った先が押した先と同じパスだと、ナビで着いていないのに上へ送ってしまうので、戻る・進むで消す
   */
  useEffect(() => {
    /**
     * 覚えていた押した先のパスを消す
     */
    const forgetPendingHref = () => {
      pendingHrefRef.current = null
    }
    window.addEventListener("popstate", forgetPendingHref)
    return () => window.removeEventListener("popstate", forgetPendingHref)
  }, [])
  return (href) => {
    /**
     * パスが変わらないと上の effect は動かない。絞り込みを付けた一覧で押すと絞り込みが外れるので、すぐ上へ送り、一覧の頭から見せる
     */
    if (href === pathname) {
      window.scrollTo({ behavior: "instant", top: 0 })
      return
    }
    pendingHrefRef.current = href
  }
}

/**
 * 学習の入口（isDesignGalleryShown ならデザインの見本も）のリンクを、アイコンと名前で並べる。今いる項目は太字と線で示し、押すと移った先の画面を上から見せる
 */
export function NavLinks({ isDesignGalleryShown = false, layout }: { isDesignGalleryShown?: boolean, layout: NavLinksLayout }) {
  /**
   * 今いる項目はクライアントで決める。レイアウトはページを移っても描き直されないので、サーバーで決めると古い印が残る
   */
  const pathname = usePathname()
  const rememberNavigationTarget = useScrollToTopOnReachingNavTarget(pathname)
  const navItems = isDesignGalleryShown ? [...NAV_ITEMS, DESIGN_GALLERY_NAV_ITEM] : NAV_ITEMS
  return (
    <ul className={LIST_CLASS[layout]}>
      {navItems.map(item => {
        const isActive = isNavItemActive(pathname, item)
        return (
          <li key={item.key}>
            <Link
              aria-current={isActive ? "page" : undefined}
              className={`${LINK_CLASS[layout]} ${isActive ? ACTIVE_CLASS[layout] : IDLE_CLASS[layout]}`}
              href={item.href}
              title={item.label}
              onNavigate={() => rememberNavigationTarget(item.href)}
            >
              <NavIcon name={item.key} />
              <span className={LABEL_CLASS[layout]}>{item.label}</span>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
