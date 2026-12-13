"use client"

import { useState, useSyncExternalStore } from "react"

import { IconButton } from "@/components/ui/IconButton"
import { bottomNoticeStore } from "@/libs/bottom-notice"

import { rescueNoticeStore } from "./rescue-notice-store"
import { useRememberOnLeave } from "./use-remember-on-leave"

/**
 * ref に `bottomNoticeStore.register` を直接渡すと、React Compiler の lint が render 中の ref の読み取りと見なす
 */
const registerNotice = bottomNoticeStore.register

/**
 * 救済が効いた後に 1 回だけ出す知らせ。画面の下に張り付けて重ねる（sticky）。fixed で重ねると、ページに知らせの分の空きが無く、
 * ページの終わり近くの要素を知らせの上へ送れないため。
 * サーバーの描画とハイドレーションの間は知らせた扱いにして何も描かず、localStorage を読んでから出す
 */
export function StreakRescueNotice({ message, rescuedDate }: { message: string, rescuedDate: string }) {
  const seenDate = useSyncExternalStore(rescueNoticeStore.subscribe, rescueNoticeStore.readSeen, () => rescuedDate)
  const [isClosed, setIsClosed] = useState(false)
  const isOpen = seenDate !== rescuedDate && !isClosed

  useRememberOnLeave({ isActive: isOpen, store: rescueNoticeStore, value: rescuedDate })

  if (!isOpen) return null

  return (
    <div
      ref={registerNotice}
      className="sticky bottom-[calc(var(--nav-bar-h)+env(safe-area-inset-bottom)+1rem)] z-40 mt-6 sm:bottom-6 sm:ml-auto sm:w-96"
      role="status"
    >
      <div className="flex items-start gap-3 rounded-card border border-select/40 bg-overlay py-3 pr-2 pl-4 shadow-float motion-safe:animate-card-rise">
        <span aria-hidden className="mt-2 size-2 shrink-0 rotate-45 rounded-[1px] bg-select" />
        <p className="flex-1 py-0.5 text-sm leading-relaxed text-fg">{message}</p>
        <IconButton
          label="知らせを閉じる"
          size="sm"
          onClick={() => {
            setIsClosed(true)
            rescueNoticeStore.recordSeen(rescuedDate)
          }}
        >
          <svg aria-hidden className="size-3.5" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="2.2" viewBox="0 0 16 16">
            <path d="m4 4 8 8M12 4l-8 8" />
          </svg>
        </IconButton>
      </div>
    </div>
  )
}
