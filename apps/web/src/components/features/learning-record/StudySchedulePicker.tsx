import { STUDY_DAILY_MINUTES, STUDY_WEEKDAYS } from "@repo/api-schema"

import { WEEKDAY_GROUP_HAS_FOCUS_RING_CLASS, HAS_FOCUS_RING_CLASS } from "@/components/ui/focus-ring-class-name"
import { FACE_LIGHT_CLASS, PRESSABLE_CLASS, SELECTED_PRESSABLE_CLASS, WEEKDAY_GROUP_PRESSABLE_CLASS } from "@/components/ui/pressable-class-name"
import {
  DAILY_MINUTES_FIELD_NAME,
  STUDY_DAILY_MINUTES_LABELS,
  STUDY_WEEKDAY_FIELD_NAME,
  STUDY_WEEKDAY_LABELS,
  type StudyDailyMinutes,
  type StudyWeekday,
  toggleStudyWeekday,
} from "@/features/learning-record/study-schedule"
import { defineClassNames } from "@/libs/class-names"

/**
 * 押すと沈むのは曜日の丸だけで、押せる範囲（label）は 1 マスのまま動かさない。
 * 丸は 40px（640px 以上は 44px）を上限に、1 マスの幅より 4px 小さくし、320px の幅でも隣の丸と重ならないようにする。
 * label の group に名前（weekday）を付けて使う。名前の無い group-* は、外側のどの `.group` にも反応するため
 */
const WEEKDAY_CHIP_BASE_CLASS = defineClassNames(`relative grid aspect-square w-[min(100%_-_4px,2.5rem)] place-items-center rounded-full border-2 text-[15px] font-bold [--depth:4px] [--wall:var(--color-line-strong)] sm:w-[min(100%_-_4px,2.75rem)] ${WEEKDAY_GROUP_HAS_FOCUS_RING_CLASS}`)

/**
 * 選んだ曜日は藤色の地で沈めたまま、選んでいない曜日は立体のままにして、色だけで伝えない
 */
const WEEKDAY_CHIP_STATE_CLASS = defineClassNames({
  checked: `${SELECTED_PRESSABLE_CLASS} ${FACE_LIGHT_CLASS.bright} border-select bg-select text-on-select`,
  unchecked: `${WEEKDAY_GROUP_PRESSABLE_CLASS} ${FACE_LIGHT_CLASS.dark} border-line-strong bg-raised text-fg-muted group-hover/weekday:brightness-110`,
})

const MINUTES_CARD_BASE_CLASS = defineClassNames(`group/minutes relative flex min-h-16 flex-col items-center justify-center gap-0.5 rounded-control border-2 px-2 py-2.5 text-fg [--depth:4px] [--wall:var(--color-line-strong)] ${FACE_LIGHT_CLASS.dark} ${HAS_FOCUS_RING_CLASS}`)

const MINUTES_CARD_STATE_CLASS = defineClassNames({
  checked: `${SELECTED_PRESSABLE_CLASS} border-select bg-select-wash`,
  unchecked: `${PRESSABLE_CLASS} border-line-strong bg-raised hover:brightness-110`,
})

/**
 * 学ぶ曜日を月〜日の 7 つのチェックボックスで選ばせる。選び直すと、月曜からの順に並べた曜日を onChange に渡す。
 * 押せる範囲は 1 マス（幅は 7 等分、高さ 48px）で、見た目の丸より広い
 */
export function StudyWeekdayPicker({
  labelledBy,
  value,
  onChange,
}: {
  /**
   * 何を選ぶかを書いた要素の id（「どの曜日に学びますか？」など）
   */
  labelledBy: string
  value: StudyWeekday[]
  onChange: (weekdays: StudyWeekday[]) => void
}) {
  return (
    <fieldset aria-labelledby={labelledBy} className="min-w-0">
      {/**
        * 左右に 6px はみ出させ、幅 300px の枠の中でも 1 マスの幅を 44px 以上にする。丸の見た目は本文の端にそろう
        */}
      <div className="-mx-1.5 grid max-w-[23rem] grid-cols-7">
        {STUDY_WEEKDAYS.map(weekday => (
          <label key={weekday} className="group/weekday relative grid h-12 cursor-pointer place-items-center">
            <input
              aria-label={`${STUDY_WEEKDAY_LABELS[weekday]}曜日`}
              checked={value.includes(weekday)}
              className="sr-only"
              name={STUDY_WEEKDAY_FIELD_NAME}
              type="checkbox"
              value={weekday}
              onChange={() => onChange(toggleStudyWeekday(value, weekday))}
            />
            <span aria-hidden className={`${WEEKDAY_CHIP_BASE_CLASS} ${WEEKDAY_CHIP_STATE_CLASS[value.includes(weekday) ? "checked" : "unchecked"]}`}>{STUDY_WEEKDAY_LABELS[weekday]}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

/**
 * 1 日の分数を 4 つのラジオボタンのカード（分数と学び方の強さ）で選ばせ、選んだ分数を onChange に渡す。640px 未満は 2 列、640px 以上は 1 行に並べる
 */
export function StudyDailyMinutesPicker({
  labelledBy,
  value,
  onChange,
}: {
  /**
   * 何を選ぶかを書いた要素の id
   */
  labelledBy: string
  value: StudyDailyMinutes
  onChange: (minutes: StudyDailyMinutes) => void
}) {
  return (
    <fieldset aria-labelledby={labelledBy} className="min-w-0">
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {STUDY_DAILY_MINUTES.map(minutes => (
          <label key={minutes} className={`${MINUTES_CARD_BASE_CLASS} ${MINUTES_CARD_STATE_CLASS[value === minutes ? "checked" : "unchecked"]}`}>
            <input
              aria-label={`${minutes} 分（${STUDY_DAILY_MINUTES_LABELS[minutes]}）`}
              checked={value === minutes}
              className="sr-only"
              name={DAILY_MINUTES_FIELD_NAME}
              type="radio"
              value={minutes}
              onChange={() => onChange(minutes)}
            />
            {/**
              * 選んだカードは枠と地の色に加えて ✓ を出し、色だけで伝えない
              */}
            <svg aria-hidden className="absolute top-2 right-2 hidden size-4 text-select group-has-checked/minutes:block" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.6" viewBox="0 0 16 16">
              <path d="m3 8.5 3.2 3L13 4.5" />
            </svg>
            <span aria-hidden className="font-display text-[22px] leading-none font-extrabold tabular-nums">
              {minutes}
              <span className="ml-0.5 font-ui text-sm font-bold">分</span>
            </span>
            <span aria-hidden className="text-xs text-fg-muted">{STUDY_DAILY_MINUTES_LABELS[minutes]}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
