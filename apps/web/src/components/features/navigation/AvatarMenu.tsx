"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { type KeyboardEvent, type MouseEvent, useEffect, useId, useRef, useState } from "react"
import { useFormStatus } from "react-dom"

import { IconButton } from "@/components/ui/IconButton"
import { UserAvatar } from "@/components/ui/UserAvatar"
import { logoutAction } from "@/features/auth/auth.actions"
import { defineClassNames } from "@/libs/class-names"

import { moveMenuFocusIndex } from "./menu-focus"

const MENU_ITEM_CLASS = defineClassNames("flex h-11 w-full items-center rounded-lg px-3 text-left text-sm text-fg hover:bg-raised focus-visible:bg-raised focus-visible:outline-2 focus-visible:outline-focus")

type PopoverPlacement = "bottom" | "top"

/**
 * 上に開くときは、サイドバーを広げたとき（1024px 以上）はアバターの右端にそろえる。左端にそろえると、幅 240px のサイドバーからはみ出して本文に重なる
 */
const POPOVER_PLACEMENT_CLASS: Record<PopoverPlacement, string> = defineClassNames({
  bottom: "top-full right-0 mt-2",
  top: "bottom-full left-0 mb-2 nav-wide:right-0 nav-wide:left-auto",
})

const listMenuItems = (popover: HTMLElement | null): HTMLElement[] =>
  Array.from(popover?.querySelectorAll<HTMLElement>("[role='menuitem']") ?? [])

/**
 * 送信中は文言で知らせ、押しても送らない。disabled にするとフォーカスが body に飛ぶので、押したときに止める
 */
function LogoutMenuItem() {
  const { pending } = useFormStatus()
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
 * 開くと最初の項目にフォーカスする。Esc で閉じたときはアバターにフォーカスを戻し、外を押して閉じたときはフォーカスを動かさない
 */
export function AvatarMenu({ avatarUrl, name, placement }: { avatarUrl: string | null, name: string | null, placement: PopoverPlacement }) {
  const pathname = usePathname()
  const [isOpen, setIsOpen] = useState(false)
  const [previousPathname, setPreviousPathname] = useState(pathname)
  const buttonRef = useRef<HTMLButtonElement>(null)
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
    const closeOnOutsidePointer = (event: PointerEvent) => {
      const target = event.target as Node
      if (popoverRef.current?.contains(target) || buttonRef.current?.contains(target)) return
      setIsOpen(false)
    }
    document.addEventListener("pointerdown", closeOnOutsidePointer)
    return () => document.removeEventListener("pointerdown", closeOnOutsidePointer)
  }, [isOpen])

  const moveFocusOrCloseMenu = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      event.preventDefault()
      setIsOpen(false)
      buttonRef.current?.focus()
      return
    }
    const items = listMenuItems(popoverRef.current)
    const next = moveMenuFocusIndex(items.indexOf(document.activeElement as HTMLElement), items.length, event.key, event.shiftKey)
    if (next === null) return
    event.preventDefault()
    items[next]?.focus()
  }

  return (
    <div className="relative">
      <IconButton
        ref={buttonRef}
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
         * tabIndex は、中の押せない所（名前・余白）を押したときにフォーカスを body に逃がさず、ここで Esc と Tab を受け続けるため
         */
        <div
          ref={popoverRef}
          className={`absolute z-40 w-52 rounded-control border border-line-strong bg-overlay p-1 shadow-float outline-none ${POPOVER_PLACEMENT_CLASS[placement]}`}
          tabIndex={-1}
          onKeyDown={moveFocusOrCloseMenu}
        >
          {name && <p className="truncate px-3 pt-2 pb-1.5 text-xs text-fg-muted">{name}</p>}
          <div aria-label="アカウント" id={menuId} role="menu">
            <Link className={MENU_ITEM_CLASS} href="/settings" role="menuitem" onClick={() => setIsOpen(false)}>設定</Link>
            <form action={logoutAction} role="none">
              <LogoutMenuItem />
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
