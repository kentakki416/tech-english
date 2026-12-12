import Link from "next/link"

import type { PassageListItemResponse } from "@repo/api-schema"

import { DifficultyBadge } from "@/components/ui/DifficultyBadge"
import { ScoreSquares } from "@/components/ui/ScoreSquares"
import { formatPassageEstimatedMinutes, resolvePassageListStatus } from "@/features/passage/passage-list-row"
import { defineClassNames } from "@/libs/class-names"

import { DIFFICULTY_LABELS } from "./labels"
import { SourceKindIcon } from "./SourceKindIcon"
import { SourceMeta } from "./SourceMeta"

/**
 * 1024px 以上で、列の名前の行と問題の行の列をそろえる
 */
export const PASSAGE_TABLE_COLUMNS_CLASS = defineClassNames("lg:grid-cols-[minmax(0,1fr)_7rem_5.5rem_9.5rem] lg:gap-x-5")

/**
 * 一覧の枠。1024px 以上で、列の名前の行と問題の行を 1 枚のカードに入れる
 */
export const PASSAGE_TABLE_FRAME_CLASS = defineClassNames("mt-3 lg:overflow-hidden lg:rounded-card lg:border lg:border-line lg:bg-surface lg:shadow-card")

/**
 * 1024px 未満はカードを並べ（640px 以上は 2 列）、1024px 以上は行を線で区切る
 */
export const PASSAGE_TABLE_ROWS_CLASS = defineClassNames("grid gap-3 sm:grid-cols-2 lg:block lg:divide-y lg:divide-line")

/**
 * 1024px 未満は 1 問 1 枚のカード（題名 → 難易度と状態 → 取得元・語数・時間・タグ）、1024px 以上は表の 1 行にする
 */
export const PASSAGE_ROW_LAYOUT_CLASS = defineClassNames(
  `grid h-full grid-cols-[auto_minmax(0,1fr)] content-start gap-x-3 gap-y-2.5 rounded-card border border-line bg-surface p-4 shadow-card [grid-template-areas:'title_title'_'badge_status'_'meta_meta'] lg:content-center lg:items-center lg:gap-y-1 lg:rounded-none lg:border-0 lg:px-5 lg:py-3.5 lg:shadow-none lg:[grid-template-areas:'title_badge_size_status'_'meta_badge_size_status'] ${PASSAGE_TABLE_COLUMNS_CLASS}`,
)

/**
 * 行は一覧の枠の中で角を切られるので、フォーカスの輪は内側に出す
 */
const ROW_CLASS = defineClassNames(
  `relative overflow-hidden transition-[background-color] duration-[160ms] before:absolute before:inset-y-0 before:left-0 before:w-[3px] before:bg-primary before:opacity-0 before:transition-opacity hover:bg-raised hover:before:opacity-100 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus ${PASSAGE_ROW_LAYOUT_CLASS}`,
)

/**
 * 問題の一覧の上に、1024px 以上でだけ列の名前の行を出す（読み上げには出さない）
 */
export function PassageListColumnHeader() {
  /**
   * 行の文は「398 語」「最高 3/4」のように単位まで含めて読めるので、列の名前は読ませない
   */
  return (
    <div aria-hidden className={`hidden border-b border-line px-5 py-2.5 text-[11px] tracking-[0.08em] text-fg-faint lg:grid ${PASSAGE_TABLE_COLUMNS_CLASS}`}>
      <span>問題</span>
      <span>難易度</span>
      <span>語数 / 目安</span>
      <span>状態</span>
    </div>
  )
}

/**
 * 問題の一覧の 1 行に、自分の挑戦の状態を札（挑戦中・未挑戦）か、最高の正解数のマスと「最高 3/4」で出す
 */
function PassageStatus({ passage }: { passage: PassageListItemResponse }) {
  const status = resolvePassageListStatus(passage.my_status)
  if (status.kind === "in_progress") {
    return <span className="inline-flex h-6 items-center rounded-full border border-select px-2.5 text-xs font-bold text-select">挑戦中</span>
  }
  if (status.kind === "unattempted") {
    return <span className="inline-flex h-6 items-center rounded-full border border-line-strong px-2.5 text-xs font-bold text-fg-faint">未挑戦</span>
  }
  return (
    <span className="inline-flex items-center gap-2">
      {/**
        * マスは何問目が正解だったかではなく数だけを表すので、1 マスずつの「Q1 正解」は読み上げない
        */}
      <span aria-hidden className="inline-flex">
        <ScoreSquares results={Array.from({ length: passage.question_count }, (_, index) => index < status.bestCorrectCount)} size="sm" />
      </span>
      <span className="text-xs font-bold text-fg tabular-nums">最高 {status.bestCorrectCount}/{passage.question_count}</span>
    </span>
  )
}

/**
 * 問題の一覧の 1 行（題名・取得元・技術タグ・難易度の札・語数・目安の時間・自分の状態）を、開始確認へのリンクとして描く。題名は 2 行まで出す
 */
export function PassageListRow({ passage }: { passage: PassageListItemResponse }) {
  const estimatedTimeText = formatPassageEstimatedMinutes(passage.time_limit_seconds)
  return (
    <Link className={ROW_CLASS} href={`/passages/${passage.id}`}>
      <p className="line-clamp-2 font-reading text-base leading-snug font-semibold text-fg [grid-area:title]">{passage.title}</p>
      <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-fg-muted [grid-area:meta]">
        <span className="inline-flex min-w-0 items-center gap-1.5">
          <SourceKindIcon kind={passage.source.kind} />
          <SourceMeta name={passage.source.name} />
        </span>
        {/**
          * 語数と時間は 1 つのまとまりとして、間で行を割らない
          */}
        <span className="inline-flex gap-3 whitespace-nowrap tabular-nums lg:hidden">
          <span>{passage.word_count} 語</span>
          <span>{estimatedTimeText}</span>
        </span>
        {passage.source.tags.length > 0 && (
          <span className="flex flex-wrap gap-1.5">
            {passage.source.tags.map(tag => (
              <span key={tag} className="rounded-sm border border-line-strong px-1.5 font-code text-[11px] leading-[18px] text-fg-muted">{tag}</span>
            ))}
          </span>
        )}
      </div>
      <div className="flex [grid-area:badge]">
        <DifficultyBadge label={DIFFICULTY_LABELS[passage.difficulty]} level={passage.difficulty} />
      </div>
      <div className="hidden text-fg-muted tabular-nums [grid-area:size] lg:block">
        <p className="text-sm"><span className="font-display font-extrabold text-fg">{passage.word_count}</span> 語</p>
        <p className="mt-0.5 text-xs">{estimatedTimeText}</p>
      </div>
      <div className="flex min-w-0 items-center [grid-area:status]">
        <PassageStatus passage={passage} />
      </div>
    </Link>
  )
}
