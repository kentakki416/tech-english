"use client"

import { type ReactNode, useMemo, useState, useSyncExternalStore } from "react"

import { IconButton } from "@/components/ui/IconButton"
import { bottomNoticeStore } from "@/libs/bottom-notice"
import { createSeenStore } from "@/libs/seen-store"

import { useRememberOnLeave } from "./use-remember-on-leave"

/**
 * ref に `bottomNoticeStore.register` を直接渡すと、React Compiler の lint が render 中の ref の読み取りと見なす
 */
const registerNotice = bottomNoticeStore.register

/**
 * 画面の下に張り付けて重ねる知らせ。seenValue ごとに 1 回だけ出す（✕ を押すか、頁を閉じる・離れると seenValue を localStorage の seenStorageKey に覚え、
 * 同じ値では次から出さない）。marker は文の前、action は文の下に置く。出している間は bottomNoticeStore に自分の要素を登録する
 */
export function BottomNotice({
  action,
  marker,
  message,
  seenStorageKey,
  seenValue,
}: {
  action?: ReactNode
  marker?: ReactNode
  message: string
  seenStorageKey: string
  seenValue: string
}) {
  /**
   * props で store を受けないのは、Server Component から関数を持つ値を渡せないため
   */
  const seenStore = useMemo(() => createSeenStore(seenStorageKey), [seenStorageKey])
  /**
   * サーバーの描画とハイドレーションの間は知らせた扱いにして何も描かず、localStorage を読んでから出す
   */
  const lastSeenValue = useSyncExternalStore(seenStore.subscribe, seenStore.readSeen, () => seenValue)
  const [isClosed, setIsClosed] = useState(false)
  const isOpen = lastSeenValue !== seenValue && !isClosed

  useRememberOnLeave({ isActive: isOpen, store: seenStore, value: seenValue })

  if (!isOpen) return null

  /**
   * fixed で重ねると、ページに知らせの分の空きが無く、ページの終わり近くの要素を知らせの上へ送れないため sticky にする
   */
  return (
    <div
      ref={registerNotice}
      className="sticky bottom-[calc(var(--nav-bar-h)+env(safe-area-inset-bottom)+1rem)] z-40 mt-6 sm:bottom-6 sm:ml-auto sm:w-96"
      role="status"
    >
      <div className="flex items-start gap-3 rounded-card border border-select/40 bg-overlay py-3 pr-2 pl-4 shadow-float motion-safe:animate-card-rise">
        {marker}
        <div className="flex-1">
          <p className="py-0.5 text-sm leading-relaxed text-fg">{message}</p>
          {action && <div className="mt-2">{action}</div>}
        </div>
        <IconButton
          label="知らせを閉じる"
          size="sm"
          onClick={() => {
            setIsClosed(true)
            seenStore.recordSeen(seenValue)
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
