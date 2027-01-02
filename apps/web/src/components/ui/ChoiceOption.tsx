import type { ReactNode } from "react"

import { defineClassNames } from "@/libs/class-names"
import { formatChoiceLetter } from "@/libs/format"

import { buildChoiceOptionClassName } from "./choice-option-class-name"
import type { ChoiceOptionState } from "./choice-option-state"

const LETTER_CLASS: Record<ChoiceOptionState, string> = defineClassNames({
  correct: "bg-correct text-on-correct",
  default: "border border-line-strong text-fg-muted",
  muted: "border border-line text-fg-faint",
  selected: "bg-select text-on-select",
  wrong: "bg-wrong text-on-wrong",
})

/**
 * 和文は UI の書体にする。Literata には和文の字が無く、代わりの書体で組まれて英文の選択肢と見た目がそろわないため
 */
const TEXT_CLASS = defineClassNames({
  en: "font-reading text-[16px] leading-snug",
  ja: "font-ui text-[15px] leading-relaxed",
})

/**
 * 正解の印（✓）のアイコンを描く。読み上げからは外す
 */
function CheckIcon() {
  return (
    <svg aria-hidden className="size-3.5" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.4" viewBox="0 0 16 16">
      <path d="m3 8.5 3.2 3L13 4.5" />
    </svg>
  )
}

/**
 * 不正解の印（×）のアイコンを描く。読み上げからは外す
 */
function CrossIcon() {
  return (
    <svg aria-hidden className="size-3.5" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="2.4" viewBox="0 0 16 16">
      <path d="m4 4 8 8M12 4l-8 8" />
    </svg>
  )
}

/**
 * 採点の後の選択肢の右端に、正解なら ✓ と「正解」、自分の答えなら「あなたの回答」（不正解なら × も）を出す。
 * 正解でも、自分が選んだ不正解でもない選択肢には何も出さない
 */
function ChoiceMarks({ isUserChoice, state }: { isUserChoice: boolean, state: ChoiceOptionState }) {
  if (state !== "correct" && !(state === "wrong" && isUserChoice)) return null
  // 正誤を色だけで伝えないよう、印と文字を添える
  return (
    <span className="flex shrink-0 flex-col items-end gap-0.5 pt-0.5 text-[12px] font-bold">
      {state === "correct" && (
        <span className="inline-flex items-center gap-1 text-correct">
          <CheckIcon />
          正解
        </span>
      )}
      {isUserChoice && (
        <span className={`inline-flex items-center gap-1 ${state === "correct" ? "text-correct" : "text-wrong"}`}>
          {state === "wrong" && <CrossIcon />}
          あなたの回答
        </span>
      )}
    </span>
  )
}

/**
 * 4 択の選択肢を、記号（index から A〜）・文・正誤の印と、state の色の立体で描く。translation を渡すと文の下に和訳を添える。
 * onSelect を渡すと押せるボタンになり、押すと onSelect を呼ぶ。選んだ選択肢は沈んだままにする。渡さないと押せない表示（採点の後・結果）になる
 */
export function ChoiceOption({
  children,
  index,
  isJustGraded = false,
  isUserChoice = false,
  lang,
  state,
  translation,
  onSelect,
}: {
  children: ReactNode
  index: number
  /**
   * 採点が返った直後（正誤の帯と一緒）に出すときに true にする。自分の答えが正解なら、沈んでいた選択肢が 1 回はねて戻る
   */
  isJustGraded?: boolean
  isUserChoice?: boolean
  lang: "en" | "ja"
  state: ChoiceOptionState
  translation?: ReactNode
  onSelect?: () => void
}) {
  const content = (
    <>
      <span className={`grid size-7 shrink-0 place-items-center rounded-md font-code text-xs font-bold ${LETTER_CLASS[state]}`}>
        {formatChoiceLetter(index)}
      </span>
      {/* flex の中の空白だけの文字は見た目に出ないが、読み上げの名前では記号と文の間を空ける */}
      {" "}
      {/* flex の子は中身のいちばん長い語より狭くならず（break-words でも縮まない）、長いコードが文の列を広げて右の札をカードの外へ押し出すので、min-w-0 で列の幅に収めてコードを箱の中で折らせる */}
      <span className="flex min-w-0 flex-1 flex-col pt-0.5">
        <span className={`${TEXT_CLASS[lang]} ${state === "muted" ? "text-fg-muted" : "text-fg"}`} lang={lang}>{children}</span>
        {translation !== undefined && <span className="mt-1 font-ui text-[13px] leading-snug text-fg-muted" lang="ja">{translation}</span>}
      </span>
      <ChoiceMarks isUserChoice={isUserChoice} state={state} />
    </>
  )
  const className = buildChoiceOptionClassName({ isInteractive: onSelect !== undefined, isJustGraded, isUserChoice, state })
  if (!onSelect) return <div className={className}>{content}</div>
  return (
    <button
      aria-pressed={state === "selected"}
      className={className}
      onClick={onSelect}
      type="button"
    >
      {content}
    </button>
  )
}
