"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"

import type { AttemptBlock } from "@repo/api-schema"

import { ProUpsellLink } from "@/components/features/plan/ProUpsellLink"
import { FOCUS_RING_CLASS } from "@/components/ui/focus-ring-class-name"
import { IconButton } from "@/components/ui/IconButton"
import { Keycap } from "@/components/ui/Keycap"
import { PLAYBACK_RATE_UPSELL, type ProUpsell } from "@/features/plan/pro-upsell"
import { useFocusReturn } from "@/libs/use-focus-return"

import type { ReadAloudAvailability, ReadAloudPlayback } from "./use-read-aloud"
import { READ_ALOUD_RATES, type ReadAloudRate } from "./use-read-aloud-rate"

const UNAVAILABLE_MESSAGES: Record<Extract<ReadAloudAvailability, "failed" | "pending">, string> = {
  failed: "この問題の読み上げは利用できません",
  pending: "読み上げの音声を準備中です",
}

/**
 * 再生速度のボタンを出し、押すと速度（READ_ALOUD_RATES）を選ぶメニューを開く。選ぶと onChange に速度を渡して閉じ、メニューの外を押すか Esc でも閉じる
 */
function SpeedMenu({ rate, onChange }: { rate: ReadAloudRate, onChange: (rate: ReadAloudRate) => void }) {
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!isOpen) return
    /**
     * メニューの外でマウスを押したら、メニューを閉じる
     */
    const closeOnOutside = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setIsOpen(false)
    }
    /**
     * Esc を押したら、メニューを閉じる
     */
    const closeOnEscape = (event: KeyboardEvent) => {
      /**
       * Esc は単語のカードの Esc と同時に効いてよい
       */
      if (event.key === "Escape") setIsOpen(false)
    }
    window.addEventListener("mousedown", closeOnOutside)
    window.addEventListener("keydown", closeOnEscape)
    return () => {
      window.removeEventListener("mousedown", closeOnOutside)
      window.removeEventListener("keydown", closeOnEscape)
    }
  }, [isOpen])

  return (
    <div ref={containerRef} className="relative">
      <button
        aria-expanded={isOpen}
        aria-haspopup="menu"
        aria-label={`再生速度 ${rate} 倍`}
        className={`flex h-8 items-center gap-1 rounded-md px-2 font-code text-[12px] text-fg-muted tabular-nums hover:bg-surface hover:text-fg ${FOCUS_RING_CLASS}`}
        onClick={() => setIsOpen(value => !value)}
        type="button"
      >
        {rate}x
        <svg aria-hidden className="size-3" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M6 15l6-6 6 6" /></svg>
      </button>
      {isOpen && (
        <div aria-label="再生速度" className="absolute right-0 bottom-full mb-2 w-36 rounded-lg border border-line-strong bg-raised p-1 shadow-[0_12px_32px_rgb(0_0_0/0.45)]" role="menu">
          <p aria-hidden className="px-2.5 pt-1.5 pb-1 text-[11px] text-fg-faint">再生速度</p>
          {READ_ALOUD_RATES.map(option => (
            <button
              key={option}
              aria-checked={rate === option}
              className={`flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left font-code text-[13px] tabular-nums outline-none hover:bg-surface focus-visible:bg-surface ${
                rate === option ? "text-primary" : "text-fg"
              }`}
              onClick={() => {
                onChange(option)
                setIsOpen(false)
              }}
              role="menuitemradio"
              type="button"
            >
              {option}x
              {rate === option && (
                <svg aria-hidden className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path d="M5 12l5 5 9-11" /></svg>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

/**
 * 速度を変えられないときの再生速度のボタン。1 倍と錠前を出し、押すと onPress（Pro の案内を開く）を呼ぶ
 */
function LockedSpeedButton({ onPress }: { onPress: () => void }) {
  return (
    <button
      aria-label="再生速度 1 倍。速さの変更は Pro"
      className={`flex h-8 items-center gap-1 rounded-md px-2 font-code text-[12px] text-fg-muted tabular-nums hover:bg-surface hover:text-fg ${FOCUS_RING_CLASS}`}
      onClick={onPress}
      type="button"
    >
      1x
      <svg aria-hidden className="size-3 text-select" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><rect height="10" rx="2" width="14" x="5" y="11" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>
    </button>
  )
}

/**
 * バーの上に出す Pro の案内（upsell）の吹き出し。開いたら吹き出しにフォーカスを移す（次の Tab で「Pro プランを見る」へ）。
 * 閉じるボタン・Esc では onClose を呼んで開いたボタンへフォーカスを戻し、吹き出しの外を押したときは onClose だけを呼ぶ（押した先のフォーカスを残す）
 */
function ReadAloudUpsellPopover({ upsell, onClose }: { upsell: ProUpsell, onClose: () => void }) {
  const containerRef = useRef<HTMLDivElement>(null)
  const close = useFocusReturn(containerRef, onClose)

  useEffect(() => {
    /**
     * 吹き出しの外でマウスを押したら閉じる
     */
    const closeOnOutside = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) onClose()
    }
    /**
     * Esc を押したら閉じる
     */
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") close()
    }
    window.addEventListener("mousedown", closeOnOutside)
    window.addEventListener("keydown", closeOnEscape)
    return () => {
      window.removeEventListener("mousedown", closeOnOutside)
      window.removeEventListener("keydown", closeOnEscape)
    }
  }, [close, onClose])

  return (
    <div
      ref={containerRef}
      aria-live="polite"
      className="absolute right-0 bottom-full mb-2 w-[min(100%,280px)] rounded-lg border border-line-strong bg-raised py-3 pr-10 pl-4 shadow-[0_12px_32px_rgb(0_0_0/0.45)] outline-none"
      tabIndex={-1}
    >
      <ProUpsellLink upsell={upsell} />
      <button
        aria-label="閉じる"
        className={`absolute top-1 right-1 grid size-11 place-items-center rounded-md text-fg-muted hover:text-fg ${FOCUS_RING_CLASS}`}
        onClick={close}
        type="button"
      >
        <svg aria-hidden className="size-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" /></svg>
      </button>
    </div>
  )
}

/**
 * 本文の読み上げの操作のバーを出す。再生・一時停止のボタン（onToggle）、読み上げ中の段落の番号と全文か段落だけか、進みの線、
 * 停止のボタン（onStop）、再生速度のメニュー（onRateChange）を並べる。音声が準備中・利用できないときは、その文言だけを出す。
 * 速度を変えられない（canChangeRate が false）ときは、速度のボタンで Pro の案内を開く。開いている案内（upsell）はバーの上に出す
 */
export function ReadAloudBar({
  availability,
  blocks,
  canChangeRate,
  isShortcutVisible,
  playback,
  progress,
  rate,
  upsell,
  onRateChange,
  onStop,
  onToggle,
  onUpsellChange,
}: {
  availability: ReadAloudAvailability
  blocks: AttemptBlock[]
  canChangeRate: boolean
  /**
   * R のキーキャップ（解答画面の 1024px 以上だけ）
   */
  isShortcutVisible: boolean
  playback: ReadAloudPlayback | null
  progress: number
  rate: ReadAloudRate
  /**
   * 開いている Pro の案内。null は閉じている
   */
  upsell: ProUpsell | null
  onRateChange: (rate: ReadAloudRate) => void
  onStop: () => void
  onToggle: () => void
  onUpsellChange: (upsell: ProUpsell | null) => void
}) {
  const paragraphCount = useMemo(() => blocks.filter(block => block.paragraph_number !== null).length, [blocks])
  const closeUpsell = useCallback(() => onUpsellChange(null), [onUpsellChange])

  if (availability === "pending" || availability === "failed") {
    return (
      <div className="flex h-12 items-center gap-3 rounded-xl border border-line bg-raised/95 px-2 pr-4 backdrop-blur">
        <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-line text-fg-faint">
          <svg className="size-3.5" fill="currentColor" viewBox="0 0 24 24"><path d="M7 5v14l12-7z" /></svg>
        </span>
        <p className="text-[13px] text-fg-muted">{UNAVAILABLE_MESSAGES[availability]}</p>
      </div>
    )
  }

  const isActive = playback !== null
  const isPlaying = playback?.isPlaying ?? false
  const paragraphNumber = playback ? (blocks[playback.blockIndex]?.paragraph_number ?? null) : null
  const playbackLabel = availability === "error"
    ? "読み上げを読み込めませんでした"
    : !isActive
      ? "全文を読み上げ"
      : paragraphNumber === null
        ? "見出し"
        : `段落 ${paragraphNumber} / ${paragraphCount}`

  return (
    <div className="relative flex h-12 items-center gap-2 rounded-xl border border-line-strong bg-raised/95 px-2 shadow-[0_10px_30px_rgb(0_0_0/0.35)] backdrop-blur sm:gap-3">
      {/**
        * 開いたまま別の案内に替わったときも、開き直してフォーカスと戻し先を取り直す
        */}
      {upsell && <ReadAloudUpsellPopover key={upsell.feature} upsell={upsell} onClose={closeUpsell} />}
      <IconButton
        disabled={availability === "loading"}
        label={isPlaying ? "読み上げを一時停止" : isActive ? "読み上げを再開" : "全文を読み上げ"}
        size="sm"
        variant="primary"
        onClick={onToggle}
      >
        {isPlaying ? (
          <svg aria-hidden className="size-3.5" fill="currentColor" viewBox="0 0 24 24"><path d="M6 5h4v14H6zM14 5h4v14h-4z" /></svg>
        ) : (
          <svg aria-hidden className="size-3.5 translate-x-px" fill="currentColor" viewBox="0 0 24 24"><path d="M7 5v14l12-7z" /></svg>
        )}
      </IconButton>

      <div className="min-w-0 shrink-0">
        <p className="text-[13px] leading-tight text-fg">{playbackLabel}</p>
        {isActive && <p className="text-[11px] leading-tight text-fg-faint">{playback.mode === "all" ? "全文" : "この段落だけ"}</p>}
      </div>

      <div aria-hidden className="h-1 min-w-8 flex-1 overflow-hidden rounded-full bg-line">
        <div className="h-full rounded-full bg-primary/80 transition-[width] duration-300 ease-out" style={{ width: `${progress * 100}%` }} />
      </div>

      {isActive && (
        <button
          aria-label="読み上げを停止"
          className={`grid size-8 shrink-0 place-items-center rounded-md text-fg-muted hover:bg-surface hover:text-fg ${FOCUS_RING_CLASS}`}
          onClick={onStop}
          type="button"
        >
          <svg aria-hidden className="size-3" fill="currentColor" viewBox="0 0 24 24"><rect height="14" rx="1.5" width="14" x="5" y="5" /></svg>
        </button>
      )}
      {canChangeRate ? <SpeedMenu rate={rate} onChange={onRateChange} /> : <LockedSpeedButton onPress={() => onUpsellChange(PLAYBACK_RATE_UPSELL)} />}
      {isShortcutVisible && <span className="hidden pr-1 lg:inline"><Keycap>R</Keycap></span>}
    </div>
  )
}

/**
 * 「読み上げ中の位置に戻る」のボタンを出し、押すと onClick を呼ぶ
 */
export function ReturnToReadingButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      className={`mx-auto mb-2 flex items-center gap-1.5 rounded-full border border-primary/40 bg-raised/95 px-3 py-1.5 text-[12px] text-primary shadow-[0_6px_20px_rgb(0_0_0/0.35)] backdrop-blur hover:border-primary/70 ${FOCUS_RING_CLASS}`}
      onClick={onClick}
      type="button"
    >
      <svg aria-hidden className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M12 5v14M6 13l6 6 6-6" /></svg>
      読み上げ中の位置に戻る
    </button>
  )
}
