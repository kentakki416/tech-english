"use client"

import Link from "next/link"
import { useEffect, useRef } from "react"

import { ProUpsellLink } from "@/components/features/plan/ProUpsellLink"
import { FOCUS_RING_CLASS } from "@/components/ui/focus-ring-class-name"
import { TAP_TARGET_CLASS } from "@/components/ui/tap-target-class-name"
import { LOCKED_CHAPTER_UPSELL } from "@/features/plan/pro-upsell"
import { useFocusReturn } from "@/libs/use-focus-return"

/**
 * 鍵のマスを押したときに、マスの下（left・top）に出す案内のカード。Free でも読める解説（readHref）へのリンクと、Pro の案内を出す。
 * 開いたらカードにフォーカスを移し、閉じるボタンか Esc で onClose を呼んで、開いたマスへフォーカスを戻す
 */
export function PathLockedTileCard({ left, readHref, top, onClose }: { left: string, readHref: string, top: number, onClose: () => void }) {
  const cardRef = useRef<HTMLElement>(null)
  const close = useFocusReturn(cardRef, onClose)

  useEffect(() => {
    /**
     * Esc を押したら閉じる
     */
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") close()
    }
    window.addEventListener("keydown", closeOnEscape)
    return () => window.removeEventListener("keydown", closeOnEscape)
  }, [close])

  return (
    <section
      ref={cardRef}
      aria-label="鍵のマス"
      className="absolute z-30 w-[min(100cqw-16px,280px)] -translate-x-1/2 rounded-control border border-line-strong bg-overlay py-3 pr-10 pl-4 text-left shadow-float outline-none"
      style={{ left, top }}
      tabIndex={-1}
    >
      <p className="text-sm text-pretty text-fg">解説は Free でも読めます</p>
      <Link
        className={`mt-1 inline-flex rounded-sm text-sm font-semibold text-primary underline-offset-2 hover:underline ${FOCUS_RING_CLASS} ${TAP_TARGET_CLASS}`}
        href={readHref}
      >
        解説を読む
      </Link>
      <div className="mt-2 border-t border-line pt-2">
        <ProUpsellLink upsell={LOCKED_CHAPTER_UPSELL} />
      </div>
      <button
        aria-label="閉じる"
        className={`absolute top-1 right-1 grid size-11 place-items-center rounded-md text-fg-muted hover:text-fg ${FOCUS_RING_CLASS}`}
        onClick={close}
        type="button"
      >
        <svg aria-hidden className="size-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" /></svg>
      </button>
    </section>
  )
}
