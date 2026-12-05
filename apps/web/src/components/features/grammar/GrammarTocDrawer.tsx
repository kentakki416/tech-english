"use client"

import { useEffect, useRef } from "react"

import { IconButton } from "@/components/ui/IconButton"
import { defineClassNames } from "@/libs/class-names"

/**
 * 640px 未満は下から、640〜1023px は左から出す。dialog の既定の中央寄せ（inset と margin: auto）を打ち消して端に付ける
 */
const DRAWER_CLASS = defineClassNames(
  "fixed inset-x-0 top-auto bottom-0 m-0 max-h-[80dvh] w-full max-w-none overflow-y-auto overscroll-contain rounded-t-card border border-line bg-surface p-0 text-fg backdrop:bg-black/60 sm:inset-y-0 sm:right-auto sm:left-0 sm:h-dvh sm:max-h-none sm:w-80 sm:rounded-none sm:rounded-r-card",
)

/**
 * Tailwind の lg と同じ幅
 */
const TOC_SIDEBAR_MEDIA_QUERY = "(min-width: 64rem)"

/**
 * showModal() の既定で、開いている間は背面が inert になってフォーカスが外に出ず、Esc で閉じると「目次」ボタンにフォーカスが戻る
 */
export function GrammarTocDrawer({ children, label }: { children: React.ReactNode, label: string }) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const close = () => dialogRef.current?.close()
  /**
   * lg の幅では引き出しが lg:hidden で隠れる。開いたまま広げると隠れたモーダルが開いたまま残って背面が inert になり、タッチだけの端末では閉じる手段が無い
   */
  useEffect(() => {
    const media = window.matchMedia(TOC_SIDEBAR_MEDIA_QUERY)
    const closeWhenSidebarShown = (event: MediaQueryListEvent) => {
      if (event.matches) dialogRef.current?.close()
    }
    media.addEventListener("change", closeWhenSidebarShown)
    return () => media.removeEventListener("change", closeWhenSidebarShown)
  }, [])
  /**
   * 幕を押したときは target が dialog 自身になる
   */
  const closeOnLinkOrBackdrop = (event: React.MouseEvent<HTMLDialogElement>) => {
    if (event.target === dialogRef.current || (event.target as Element).closest("a")) close()
  }
  return (
    <>
      <button
        aria-haspopup="dialog"
        className="flex h-11 w-full cursor-pointer items-center gap-3 border-b border-line bg-canvas/90 px-4 text-left text-sm text-fg backdrop-blur-md focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus"
        type="button"
        onClick={() => dialogRef.current?.showModal()}
      >
        <TocIcon />
        <span className="font-bold">目次</span>
        <span className="min-w-0 truncate text-fg-muted">{label}</span>
      </button>
      <dialog ref={dialogRef} aria-label="目次" className={DRAWER_CLASS} onClick={closeOnLinkOrBackdrop}>
        {/**
          * 中身の下の空いた所を押しても幕と見分けられるよう、中身で dialog の高さを埋める
          */}
        <div className="min-h-full">
          <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-surface py-1 pr-2 pl-5">
            <p className="text-sm font-bold text-fg">目次</p>
            <IconButton label="目次を閉じる" onClick={close}>
              <svg aria-hidden className="size-5" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="2" viewBox="0 0 24 24">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </IconButton>
          </div>
          {children}
        </div>
      </dialog>
    </>
  )
}

function TocIcon() {
  return (
    <svg aria-hidden className="size-5 shrink-0 text-fg-muted" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="2" viewBox="0 0 24 24">
      <path d="M4 6h16M4 12h16M4 18h10" />
    </svg>
  )
}
