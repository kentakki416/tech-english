"use client"

import { useEffect, useRef } from "react"

import { ProUpsellLink } from "@/components/features/plan/ProUpsellLink"
import { FOCUS_RING_CLASS } from "@/components/ui/focus-ring-class-name"
import { LOCKED_CHAPTER_UPSELL } from "@/features/plan/pro-upsell"

/**
 * 鍵のマスを押したときに、マスの下（left・top）に出す Pro の案内のカード。開いたらカードにフォーカスを移し（次の Tab で「Pro プランを見る」へ）、
 * 閉じるボタンか Esc で onClose を呼ぶ
 */
export function PathLockedTileCard({ left, top, onClose }: { left: string, top: number, onClose: () => void }) {
  const cardRef = useRef<HTMLElement>(null)

  useEffect(() => {
    cardRef.current?.focus()
    /**
     * Esc を押したら閉じる
     */
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose()
    }
    window.addEventListener("keydown", closeOnEscape)
    return () => window.removeEventListener("keydown", closeOnEscape)
  }, [onClose])

  return (
    <section
      ref={cardRef}
      aria-label="鍵のマス"
      className="absolute z-30 w-[min(100cqw-16px,280px)] -translate-x-1/2 rounded-control border border-line-strong bg-overlay py-3 pr-10 pl-4 text-left shadow-float outline-none"
      style={{ left, top }}
      tabIndex={-1}
    >
      <ProUpsellLink upsell={LOCKED_CHAPTER_UPSELL} />
      <button
        aria-label="閉じる"
        className={`absolute top-1 right-1 grid size-11 place-items-center rounded-md text-fg-muted hover:text-fg ${FOCUS_RING_CLASS}`}
        onClick={onClose}
        type="button"
      >
        <svg aria-hidden className="size-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" /></svg>
      </button>
    </section>
  )
}
