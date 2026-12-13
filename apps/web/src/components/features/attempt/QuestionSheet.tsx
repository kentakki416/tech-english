import { Button } from "@/components/ui/Button"

/**
 * 1024px 未満で画面の下に出す設問のシート。閉じているときは回答数と開くボタンだけを出し、押すと onToggle で開閉する。
 * 開いているときは上の行に設問の番号のボタン（tabs）と閉じるボタン、その下に設問（children）と提出ボタンを出し、提出ボタンで onOpenSubmitConfirm を呼ぶ
 */
export function QuestionSheet({
  answeredCount,
  children,
  currentIndex,
  isInert = false,
  isOpen,
  questionCount,
  tabs,
  onOpenSubmitConfirm,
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
  tabs: React.ReactNode
  onOpenSubmitConfirm: () => void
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
          <div className="border-t border-line p-3">
            <Button isBlock onClick={onOpenSubmitConfirm}>提出する</Button>
          </div>
        </div>
      )}
    </div>
  )
}
