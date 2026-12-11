import type { ComponentProps } from "react"

import { FOCUS_RING_CLASS } from "./focus-ring-class-name"

type ChipProps = Omit<ComponentProps<"button">, "aria-pressed" | "className"> & {
  /**
   * Button の className と同じ（余白・並びだけ）
   */
  className?: string
  isSelected: boolean
}

/**
 * 選ぶ・外すを切り替える丸いボタン。選んでいるときは主色の枠と地にして ✓ を出し、aria-pressed で選んでいることを伝える。
 * 見た目は高さ 32px で、押せる範囲は透明な広がり（before）で 44px にする。type を渡さなければ button になる
 */
export function Chip({ children, className = "", isSelected, type = "button", ...props }: ChipProps) {
  return (
    <button
      {...props}
      aria-pressed={isSelected}
      /**
       * before は枠（1px）の内側から測るので、枠の分も広げる。
       * transition に outline-color を含めない（フォーカスの輪が文字の色から遅れて変わるため）
       */
      className={`relative inline-flex h-8 min-w-11 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full border px-3 text-xs transition-[color,background-color,border-color] duration-[160ms] before:absolute before:-inset-x-px before:inset-y-[-7px] ${FOCUS_RING_CLASS} disabled:pointer-events-none disabled:opacity-50 ${
        isSelected ? "border-primary/60 bg-primary-wash text-primary" : "border-line text-fg-muted hover:border-line-strong hover:text-fg"
      } ${className}`}
      type={type}
    >
      {/**
        * 選んだことを色だけで伝えない
        */}
      {isSelected && (
        <svg aria-hidden className="size-3" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24"><path d="M5 12l5 5 9-11" /></svg>
      )}
      {children}
    </button>
  )
}
