import { defineClassNames } from "@/libs/class-names"

import { HAS_FOCUS_RING_CLASS } from "./focus-ring-class-name"

const TRACK_CLASS = defineClassNames("relative block h-[22px] w-[38px] shrink-0 rounded-full border-2 border-line-control bg-canvas after:absolute after:top-0.5 after:left-0.5 after:size-3.5 after:rounded-full after:bg-fg-muted after:transition-[translate] after:duration-150 peer-checked:border-primary peer-checked:bg-primary peer-checked:after:translate-x-4 peer-checked:after:bg-on-primary motion-reduce:after:transition-none")

/**
 * 設定のオン・オフのスイッチ。label の文字と、押すと左右に動くつまみを 1 行に並べ、文字を押しても切り替わる。
 * 切り替えると、切り替えた後のオン・オフを onChange に渡す。describedBy を渡すと、その id の要素をスイッチの説明として読み上げる
 */
export function Switch({
  checked,
  describedBy,
  label,
  onChange,
}: {
  checked: boolean
  describedBy?: string
  label: string
  onChange: (checked: boolean) => void
}) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center justify-between gap-4 sm:justify-start">
      <span className="text-sm text-fg">{label}</span>
      <span className={`relative flex rounded-full ${HAS_FOCUS_RING_CLASS}`}>
        <input
          aria-describedby={describedBy}
          checked={checked}
          className="peer sr-only"
          role="switch"
          type="checkbox"
          onChange={event => onChange(event.target.checked)}
        />
        <span aria-hidden className={TRACK_CLASS} />
      </span>
    </label>
  )
}
