import { FADE_ABOVE_BAR_CLASS } from "@/components/ui/fade-above-bar-class-name"

/**
 * 1024px 未満で画面の下に出す設問のシート。閉じているときは回答数と開くボタンだけを出し、押すと onToggle で開閉する。
 * 開いているときは上の行に設問の番号のボタン（tabs）と閉じるボタン、その下に設問（children）と提出のボタン（submitButton）を出し、
 * 提出の区画の上に重ねた淡い地で、区画の裏へ続く設問の切れ目を淡くする
 */
export function QuestionSheet({
  answeredCount,
  children,
  currentIndex,
  isInert = false,
  isOpen,
  questionCount,
  submitButton,
  tabs,
  onToggle,
}: {
  answeredCount: number
  children: React.ReactNode
  currentIndex: number
  /**
   * 一時停止中はキーボードでも操作できないようにする
   */
  isInert?: boolean
  isOpen: boolean
  questionCount: number
  submitButton: React.ReactNode
  tabs: React.ReactNode
  onToggle: () => void
}) {
  /**
   * 開いたら解答の上部バー（h-14）のすぐ下まで広げ、375×667 でも設問と 4 つの選択肢をシートの中でスクロールせずに見せる
   */
  const sheetHeightClass = isOpen ? "h-[calc(100dvh-3.5rem)]" : "h-16"
  return (
    <div
      className={`fixed inset-x-0 bottom-0 z-30 flex flex-col rounded-t-2xl border-t border-line-strong bg-surface shadow-[0_-12px_40px_rgb(0_0_0/0.4)] transition-[height] duration-300 lg:hidden ${sheetHeightClass}`}
      inert={isInert}
    >
      {/**
        * 開いている間は取っ手を出さない。上の行の設問の番号のフォーカスの輪と重なるため
        */}
      {!isOpen && <span aria-hidden className="absolute top-1.5 left-1/2 h-1 w-10 -translate-x-1/2 rounded-full bg-line-strong" />}
      {/**
        * 開閉で同じボタンを残し、押した後もフォーカスがボタンに残るようにする
        */}
      <div className={`flex shrink-0 items-center ${isOpen ? "h-14" : "h-16"}`}>
        {isOpen && <div className="flex items-center gap-1 pl-4">{tabs}</div>}
        <button
          aria-controls="question-sheet-body"
          aria-expanded={isOpen}
          className={`flex h-full items-center gap-3 px-4 text-left outline-none focus-visible:bg-raised ${isOpen ? "ml-auto" : "w-full"}`}
          onClick={onToggle}
          type="button"
        >
          {!isOpen && (
            <>
              <span className="text-sm font-semibold text-fg">設問</span>
              <span className="text-sm text-fg-muted tabular-nums">回答 {answeredCount} / {questionCount}</span>
            </>
          )}
          <span className="ml-auto text-sm text-fg-muted">{isOpen ? "本文に戻る" : `Q${currentIndex + 1} を開く`}</span>
        </button>
      </div>
      {isOpen && (
        <div className="flex min-h-0 flex-1 flex-col border-t border-line" id="question-sheet-body">
          <div className="min-h-0 flex-1">{children}</div>
          {/**
            * 淡い地を区画の線の上で止めて線を残すため、線は内側の要素に引く
            */}
          <div className="relative">
            <span aria-hidden className={`${FADE_ABOVE_BAR_CLASS} from-surface/0 to-surface`} />
            <div className="border-t border-line p-3">
              {submitButton}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
