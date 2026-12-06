"use client"

import Link from "next/link"

import { Button } from "@/components/ui/Button"
import { FOCUS_RING_CLASS } from "@/components/ui/focus-ring-class-name"
import { SoundEffectToggle } from "@/components/ui/SoundEffectToggle"
import { TAP_TARGET_CLASS } from "@/components/ui/tap-target-class-name"
import { useSoundEffects } from "@/libs/sound-effects"

/**
 * 答えている間の数（いまの問題・答えた数・採点）。始める前と結果では null
 */
export type GrammarTestTopBarAnswering = {
  answeredCount: number
  canSubmit: boolean
  currentNumber: number
  isSubmitting: boolean
  onSubmit: () => void
}

/**
 * 章末テストの専用の上部バー（ナビの代わり）。下の線は答えた数の割合で、数は右の「3 / 9」と番号のタブで伝えるので読み上げない
 */
export function GrammarTestTopBar({
  answering,
  chapterHref,
  exerciseCount,
  isResult,
  title,
}: {
  answering: GrammarTestTopBarAnswering | null
  chapterHref: string
  exerciseCount: number
  isResult: boolean
  /**
   * 「第 6 章 受動態 章末テスト」
   */
  title: string
}) {
  const sound = useSoundEffects()

  return (
    <header className="relative z-20 flex h-14 shrink-0 items-center gap-3 border-b border-line bg-canvas px-3 sm:px-4">
      <Link
        className={`inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1.5 text-sm text-fg-muted hover:bg-raised hover:text-fg ${FOCUS_RING_CLASS} ${TAP_TARGET_CLASS}`}
        href={chapterHref}
        title={isResult ? undefined : "答えはこの端末に 24 時間保存されます"}
      >
        <svg aria-hidden className="size-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
          <path d="M15 18l-6-6 6-6" />
        </svg>
        {isResult ? "章のトップへ" : "やめる"}
      </Link>
      <p className="hidden min-w-0 flex-1 truncate text-center text-[15px] font-bold text-fg md:block">{title}</p>
      <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
        {answering && (
          <p className="font-display text-sm font-extrabold text-fg-muted tabular-nums">
            <span aria-hidden>{answering.currentNumber} / {exerciseCount}</span>
            <span className="sr-only">{exerciseCount} 問中 {answering.currentNumber} 問目</span>
          </p>
        )}
        <SoundEffectToggle className="h-8" isEnabled={sound.isEnabled} showsLabel={false} onToggle={sound.toggle} />
        {answering && (
          <div className="hidden lg:block">
            <Button disabled={!answering.canSubmit} isBusy={answering.isSubmitting} size="sm" onClick={answering.onSubmit}>
              {answering.isSubmitting ? "採点しています" : "採点する"}
            </Button>
          </div>
        )}
      </div>
      {answering && (
        <div aria-hidden className="absolute inset-x-0 -bottom-px h-0.5 bg-line">
          <div className="h-full bg-primary transition-[width] duration-300" style={{ width: `${(answering.answeredCount / Math.max(exerciseCount, 1)) * 100}%` }} />
        </div>
      )}
    </header>
  )
}
