"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

import { FOCUS_RING_CLASS } from "@/components/ui/focus-ring-class-name"
import { FACE_LIGHT_CLASS, PRESSABLE_CLASS } from "@/components/ui/pressable-class-name"
import { defineClassNames } from "@/libs/class-names"

import { DESIGN_GALLERY_NAV_ITEM, isNavItemActive, NAV_ITEMS } from "./nav-items"
import { NavIcon } from "./NavIcon"

type NavLinksLayout = "bottom" | "side"

const LIST_CLASS: Record<NavLinksLayout, string> = defineClassNames({
  bottom: "grid h-(--nav-bar-h) grid-cols-5 items-start",
  side: "flex flex-col",
})

/**
 * side は項目の下に、今いる項目のキーキャップの厚み（--depth）の分の余白を、どの項目にも取る。今いる項目が替わっても項目の位置を動かさないため。
 * bottom はタブの高さを決めておき、項目を上 6px・下 6px（厚みの 4px を含む）だけ小さくしてキーキャップの形を見せる。押せる範囲は透明な広がり（before）でタブの枠いっぱいに戻す
 */
const LINK_CLASS: Record<NavLinksLayout, string> = defineClassNames({
  bottom: "relative mx-1 mt-1.5 flex h-[calc(var(--nav-bar-h)-12px)] flex-col items-center justify-center gap-0.5 rounded-control text-[11px] [--depth:4px] before:absolute before:-inset-x-1 before:-top-1.5 before:-bottom-1.5 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus",
  side: `relative mb-(--depth) flex h-11 items-center justify-center gap-3 rounded-control px-3 text-[15px] [--depth:4px] ${FOCUS_RING_CLASS} nav-wide:justify-start`,
})

/**
 * 今いる項目は、暗い面のキーキャップ（面の光・厚み・床の影）にし、押すと沈んで戻る。色だけで示さないよう、形（厚み）と太字で示す。
 * 強制カラーでは厚みと床の影が消えるので、輪郭を枠で残す
 */
const ACTIVE_CLASS = defineClassNames(`${PRESSABLE_CLASS} ${FACE_LIGHT_CLASS.dark} bg-raised font-bold text-fg [--wall:var(--color-line-strong)] hover:bg-overlay forced-colors:border-2`)

/**
 * transition は色と地だけにする。`transition-colors` は outline-color も含み、フォーカスの輪が文字の色から遅れて変わるため
 */
const IDLE_CLASS: Record<NavLinksLayout, string> = defineClassNames({
  bottom: "text-fg-muted transition-[color] duration-[160ms] hover:text-fg",
  side: "text-fg-muted transition-[color,background-color] duration-[160ms] hover:bg-raised/60 hover:text-fg",
})

/**
 * アイコンだけの幅（640〜1023px）でも、項目の名前は読み上げに残す
 */
const LABEL_CLASS: Record<NavLinksLayout, string> = defineClassNames({
  bottom: "",
  side: "sr-only nav-wide:not-sr-only",
})

/**
 * 学習の入口（isDesignGalleryShown ならデザインの見本も）のリンクを、アイコンと名前で並べる。今いる項目はキーキャップと太字で示し、押し直すと画面を上から見せる
 */
export function NavLinks({ isDesignGalleryShown = false, layout }: { isDesignGalleryShown?: boolean, layout: NavLinksLayout }) {
  /**
   * 今いる項目はクライアントで決める。レイアウトはページを移っても描き直されないので、サーバーで決めると古い印が残る
   */
  const pathname = usePathname()
  /**
   * 押した項目が今いる画面（href がパスと同じ）なら、すぐ画面の上へ送る
   */
  const scrollToTopOnReselect = (href: string) => {
    /**
     * パスが変わらない遷移では上へ送られない。絞り込みを付けた一覧で押すと絞り込みが外れるので、一覧の頭から見せる
     */
    if (href === pathname) window.scrollTo({ behavior: "instant", top: 0 })
  }
  const navItems = isDesignGalleryShown ? [...NAV_ITEMS, DESIGN_GALLERY_NAV_ITEM] : NAV_ITEMS
  return (
    <ul className={LIST_CLASS[layout]}>
      {navItems.map(item => {
        const isActive = isNavItemActive(pathname, item)
        return (
          <li key={item.key}>
            <Link
              aria-current={isActive ? "page" : undefined}
              className={`${LINK_CLASS[layout]} ${isActive ? ACTIVE_CLASS : IDLE_CLASS[layout]}`}
              href={item.href}
              title={item.label}
              onNavigate={() => scrollToTopOnReselect(item.href)}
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
