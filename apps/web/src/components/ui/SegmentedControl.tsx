import { defineClassNames } from "@/libs/class-names"

import { FOCUS_RING_CLASS } from "./focus-ring-class-name"
import { TAB_KEYCAP_CLASS } from "./pressable-class-name"
import { TAP_TARGET_CLASS } from "./tap-target-class-name"

type SegmentedOption<T extends string> = {
  label: string
  value: T
}

/**
 * 項目名は折り返すと 32px の面からはみ出すので折り返さず、320px の幅でも 3 つが 1 行に収まるよう、360px 未満では左右の余白を詰める。
 * 高さ 32px の面も、余白を詰めた短い項目名の幅も 44px に届かないので、押せる範囲を広げる。
 * 項目の間は 4px なので、幅が 36px に届かない項目（360px 未満で全角 1 字・半角 2 字までの項目名）は広がりが左の項目の箱にかかり、左の項目の右端を押すとその項目が選ばれる。項目名はそれより長くする
 */
const OPTION_BASE_CLASS = defineClassNames(`h-8 rounded-[9px] px-3.5 text-[13px] whitespace-nowrap max-[360px]:px-2.5 [--depth:4px] ${TAP_TARGET_CLASS} ${FOCUS_RING_CLASS}`)

/**
 * 分割ボタンはタブの仲間なので、選んだ項目は値を選ぶカードのように沈めず、今の項目のキーキャップで立てる。
 * 選んでいない項目は溝の中の平らな文字にし、溝の高さが選んだ項目と同じになるよう、厚みの分の余白だけ取る
 */
const OPTION_STATE_CLASS = defineClassNames({
  selected: TAB_KEYCAP_CLASS.current,
  unselected: `${TAB_KEYCAP_CLASS.idle} mb-(--depth) cursor-pointer font-medium hover:bg-raised/60`,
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
