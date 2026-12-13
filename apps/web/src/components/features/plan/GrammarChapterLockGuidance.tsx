"use client"

import { useId } from "react"

import { LumiReaction } from "@/components/features/learning-reward/LumiReaction"
import { ButtonLink } from "@/components/ui/Button"
import { buildLockedChapterReaction, LOCKED_CHAPTER_UPSELL } from "@/features/plan/pro-upsell"

import { ProUpsellLink } from "./ProUpsellLink"

/**
 * 今のプランでは問題に鍵のかかった章の案内。励ますルミと、Free でできること（解説を読む・ボードへ戻る）、Pro の案内の順に出す。
 * readHref は解説の行き先で、null（もう解説を開いている）ならボタンを出さない
 */
export function GrammarChapterLockGuidance({ readHref }: { readHref: string | null }) {
  const headingId = useId()
  const reaction = buildLockedChapterReaction()

  return (
    <section aria-labelledby={headingId} className="px-2 py-6 text-center sm:px-8 sm:py-8">
      <LumiReaction isAnimated reaction={reaction} />
      <h2 className="mt-4 text-lg font-semibold text-fg" id={headingId}>{reaction.heading}</h2>
      <p className="mt-2 text-sm leading-relaxed text-balance text-fg-muted [word-break:auto-phrase]">{reaction.message}</p>
      <div className={`mt-6 grid gap-3 ${readHref === null ? "" : "sm:grid-cols-2"}`}>
        {readHref !== null && <ButtonLink isBlock href={readHref} variant="primary">解説を読む</ButtonLink>}
        <ButtonLink isBlock href="/" variant={readHref === null ? "primary" : "secondary"}>ホームのボードへ</ButtonLink>
      </div>
      <div className="mt-6 border-t border-line pt-5">
        <ProUpsellLink upsell={LOCKED_CHAPTER_UPSELL} />
      </div>
    </section>
  )
}
