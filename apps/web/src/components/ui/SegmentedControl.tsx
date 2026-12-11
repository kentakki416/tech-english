import { FOCUS_RING_CLASS } from "./focus-ring-class-name"

type SegmentedOption<T extends string> = {
  label: string
  value: T
}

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
          /**
           * 選んだ項目は、地の色に加えて太字と下の厚みで示し、色だけで伝えない。
           * 項目は高さ 32px なので、透明な広がり（before）で押せる範囲を 44px にする
           */
          className={`relative h-8 cursor-pointer rounded-[9px] px-3.5 text-[13px] transition-[color,background-color] duration-[160ms] before:absolute before:inset-x-0 before:-inset-y-1.5 ${FOCUS_RING_CLASS} ${
            option.value === value ? "bg-overlay font-bold text-fg shadow-[0_2px_0_var(--color-line-strong)]" : "font-medium text-fg-muted hover:text-fg"
          }`}
          type="button"
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}
