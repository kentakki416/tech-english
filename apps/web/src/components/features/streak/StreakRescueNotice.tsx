"use client"

import { useState, useSyncExternalStore } from "react"

import { IconButton } from "@/components/ui/IconButton"
import { createSeenStore } from "@/libs/seen-store"

import { useRememberOnLeave } from "./use-remember-on-leave"

/**
 * 値は最後に知らせた救済の日（`YYYY-MM-DD`）
 */
const rescueNoticeStore = createSeenStore("tech-english:streak-rescue-notice")

/**
 * 救済が効いた後に 1 回だけ出す知らせ。画面の下に重ね、レイアウトを動かさない。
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
      className="fixed inset-x-4 bottom-[calc(var(--nav-bar-h)+env(safe-area-inset-bottom)+1rem)] z-40 sm:inset-x-auto sm:right-6 sm:bottom-6 sm:w-96"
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
