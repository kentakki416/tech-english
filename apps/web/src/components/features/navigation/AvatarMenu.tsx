"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { type KeyboardEvent, type MouseEvent, useEffect, useId, useRef, useState } from "react"
import { useFormStatus } from "react-dom"

import { IconButton } from "@/components/ui/IconButton"
import { UserAvatar } from "@/components/ui/UserAvatar"
import { logoutAction } from "@/features/auth/auth.actions"
import { LEGAL_DOCUMENTS } from "@/features/legal/legal-documents"
import { buildPlanPageHref } from "@/features/plan/plan-page"
import { defineClassNames } from "@/libs/class-names"

import { moveMenuFocusIndex } from "./menu-focus"

const MENU_ITEM_CLASS = defineClassNames("flex h-11 w-full items-center rounded-lg px-3 text-left text-sm text-fg hover:bg-raised focus-visible:bg-raised focus-visible:outline-2 focus-visible:outline-focus")

/**
 * 法務の文書の項目は、アカウントの操作より目立たせない
 */
const LEGAL_MENU_ITEM_CLASS = defineClassNames("flex h-11 w-full items-center rounded-lg px-3 text-left text-xs text-fg-muted hover:bg-raised hover:text-fg focus-visible:bg-raised focus-visible:text-fg focus-visible:outline-2 focus-visible:outline-focus")

type PopoverPlacement = "bottom" | "top"

/**
 * 上に開くときは、サイドバーを広げたとき（1024px 以上）はアバターの右端にそろえる。左端にそろえると、幅 240px のサイドバーからはみ出して本文に重なる
 */
const POPOVER_PLACEMENT_CLASS: Record<PopoverPlacement, string> = defineClassNames({
  bottom: "top-full right-0 mt-2",
  top: "bottom-full left-0 mb-2 nav-wide:right-0 nav-wide:left-auto",
})

/**
 * メニューの枠（popover）の中の項目（role="menuitem"）を、並んだ順の配列で返す。枠が無ければ空の配列を返す
 */
const listMenuItems = (popover: HTMLElement | null): HTMLElement[] =>
  Array.from(popover?.querySelectorAll<HTMLElement>("[role='menuitem']") ?? [])

/**
 * メニューの「ログアウト」の項目を出し、押すとフォームを送る。送信中は「ログアウトしています…」と出し、押しても送らない
 */
function LogoutMenuItem() {
  const { pending } = useFormStatus()
  /**
   * 送信中に押されたら、フォームを送り直さないよう押した動きを止める。
   * disabled にするとフォーカスが body に飛ぶので、押したときに止める
   */
  const preventResubmit = (event: MouseEvent<HTMLButtonElement>) => {
    if (pending) event.preventDefault()
  }
  return (
    <button
      aria-busy={pending}
      className={`${MENU_ITEM_CLASS} ${pending ? "cursor-wait" : "cursor-pointer"}`}
      role="menuitem"
      type="submit"
      onClick={preventResubmit}
    >
      {pending ? "ログアウトしています…" : "ログアウト"}
    </button>
  )
}

/**
 * アバターのボタンと、押すと開くアカウントのメニュー（名前・設定・プラン・ログアウト・法務の文書）を出す。開くと最初の項目にフォーカスし、上下・Tab・Home・End で項目を移る。
 * Esc で閉じたときはアバターにフォーカスを戻す。外を押したときとページが移ったときも閉じ、外を押して閉じたときはフォーカスを動かさない
 */
export function AvatarMenu({ avatarUrl, name, placement }: { avatarUrl: string | null, name: string | null, placement: PopoverPlacement }) {
  const pathname = usePathname()
  const [isOpen, setIsOpen] = useState(false)
  const [previousPathname, setPreviousPathname] = useState(pathname)
  const avatarButtonRef = useRef<HTMLButtonElement>(null)
  const popoverRef = useRef<HTMLDivElement>(null)
  const menuId = useId()

  /**
   * ブラウザの戻る・進むのようにメニューの外の操作でページが移ったときも閉じる。開いたままだと、移った先でも Tab がメニューの中を回り続ける
   */
  if (previousPathname !== pathname) {
    setPreviousPathname(pathname)
    setIsOpen(false)
  }

  useEffect(() => {
    if (!isOpen) return
    listMenuItems(popoverRef.current)[0]?.focus()
    /**
     * メニューとアバターのボタンの外を押したら、メニューを閉じる
     */
    const closeOnOutsidePointer = (event: PointerEvent) => {
      const target = event.target as Node
      if (popoverRef.current?.contains(target) || avatarButtonRef.current?.contains(target)) return
      setIsOpen(false)
    }
    document.addEventListener("pointerdown", closeOnOutsidePointer)
    return () => document.removeEventListener("pointerdown", closeOnOutsidePointer)
  }, [isOpen])

  /**
   * メニューで押したキーが Esc なら、メニューを閉じてアバターにフォーカスを戻す。項目を移るキーなら、moveMenuFocusIndex が決めた項目にフォーカスを移す
   */
  const moveFocusOrCloseMenu = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      event.preventDefault()
      setIsOpen(false)
      avatarButtonRef.current?.focus()
      return
    }
    const menuItems = listMenuItems(popoverRef.current)
    const nextFocusIndex = moveMenuFocusIndex(menuItems.indexOf(document.activeElement as HTMLElement), menuItems.length, event.key, event.shiftKey)
    if (nextFocusIndex === null) return
    event.preventDefault()
    menuItems[nextFocusIndex]?.focus()
  }

  return (
    <div className="relative">
      <IconButton
        ref={avatarButtonRef}
        aria-controls={isOpen ? menuId : undefined}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        label="アカウントのメニュー"
        onClick={() => setIsOpen(current => !current)}
      >
        <UserAvatar avatarUrl={avatarUrl} className="size-8 text-sm" name={name} size={32} />
      </IconButton>
      {isOpen && (
        /**
         * tabIndex は、中の押せない所（名前・余白）を押したときにフォーカスを body に逃がさず、ここで Esc と Tab を受け続けるため。
         * 高さの低い画面（スマホの横向き）でも端の項目が画面の外に出ないよう、上下のバーとアバターの分（8rem）を画面の高さから引いた高さで止め、中をスクロールさせる
         */
        <div
          ref={popoverRef}
          className={`absolute z-40 max-h-[calc(100dvh-8rem)] w-52 overflow-y-auto rounded-control border border-line-strong bg-overlay p-1 shadow-float outline-none ${POPOVER_PLACEMENT_CLASS[placement]}`}
          tabIndex={-1}
          onKeyDown={moveFocusOrCloseMenu}
        >
          {name && <p className="truncate px-3 pt-2 pb-1.5 text-xs text-fg-muted">{name}</p>}
          <div aria-label="アカウント" id={menuId} role="menu">
            <Link className={MENU_ITEM_CLASS} href="/settings" role="menuitem" onClick={() => setIsOpen(false)}>設定</Link>
            <Link className={MENU_ITEM_CLASS} href={buildPlanPageHref("avatar_menu")} role="menuitem" onClick={() => setIsOpen(false)}>プラン</Link>
            <form action={logoutAction} role="none">
              <LogoutMenuItem />
            </form>
            <div aria-label="規約とポリシー" className="mt-1 border-t border-line pt-1" role="group">
              {LEGAL_DOCUMENTS.map(document => (
                <Link key={document.slug} className={LEGAL_MENU_ITEM_CLASS} href={document.href} role="menuitem" onClick={() => setIsOpen(false)}>
                  {document.title}
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
