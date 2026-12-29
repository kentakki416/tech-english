import { defineClassNames } from "@/libs/class-names"

import { FOCUS_RING_CLASS } from "./focus-ring-class-name"
import { FACE_LIGHT_CLASS, PRESSABLE_CLASS } from "./pressable-class-name"

type SegmentedOption<T extends string> = {
  label: string
  value: T
}

/**
 * 項目は高さ 32px なので、透明な広がり（before）で押せる範囲を 44px にする。
 * 項目名は折り返すと 32px の面からはみ出すので折り返さず、320px の幅でも 3 つが 1 行に収まるよう、360px 未満では左右の余白を詰める
 */
const OPTION_BASE_CLASS = defineClassNames(`relative h-8 rounded-[9px] px-3.5 text-[13px] whitespace-nowrap max-[360px]:px-2.5 [--depth:4px] before:absolute before:inset-x-0 before:-inset-y-1.5 ${FOCUS_RING_CLASS}`)

/**
 * 分割ボタンはタブの仲間なので、選んだ項目は値を選ぶカードのように沈めず、暗い面のキーキャップで立てて、形（厚み）と太字で示す。強制カラーでは厚みと床の影が消えるので、輪郭を Highlight の枠で残す。
 * 選んでいない項目は溝の中の平らな文字にし、溝の高さが選んだ項目と同じになるよう、厚みの分の余白だけ取る
 */
const OPTION_STATE_CLASS = defineClassNames({
  selected: `${PRESSABLE_CLASS} ${FACE_LIGHT_CLASS.dark} bg-raised font-bold text-fg [--wall:var(--color-line-strong)] hover:bg-overlay forced-colors:border-2 forced-colors:border-[Highlight]`,
  unselected: "mb-(--depth) cursor-pointer font-medium text-fg-muted transition-[color,background-color] duration-[160ms] hover:bg-raised/60 hover:text-fg",
})

/**
 * 2〜4 個の項目から 1 つを選ぶ切り替えのボタンの組。value の項目を選んだ見た目にし、項目を押すとその値を onChange に渡す
 */
export function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  /**
   * 何を切り替えるかの読み上げの名前（「表示の期間」など）
   */
  label: string
  options: readonly SegmentedOption<T>[]
  value: T
  onChange: (value: T) => void
}) {
  return (
    <div aria-label={label} className="inline-flex gap-1 rounded-control bg-canvas p-1 inset-ring inset-ring-line" role="group">
      {options.map(option => (
        <button
          key={option.value}
          aria-pressed={option.value === value}
          className={`${OPTION_BASE_CLASS} ${OPTION_STATE_CLASS[option.value === value ? "selected" : "unselected"]}`}
          type="button"
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}
