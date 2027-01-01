import Link from "next/link"

import type { StudyHistoryEntryResponse } from "@repo/api-schema"

import { PassageInlineText } from "@/components/features/passage/PassageInlineText"
import { FOCUS_RING_CLASS } from "@/components/ui/focus-ring-class-name"
import { ScoreSquares } from "@/components/ui/ScoreSquares"
import {
  buildStudyHistoryEntryHref,
  formatStudyHistoryEntryNote,
  formatStudyHistoryEntryResult,
  getStudyHistoryEntrySeconds,
  getStudyHistoryEntryTime,
  getStudyHistoryEntryTitle,
  getStudyHistoryKindLabel,
} from "@/features/learning-record/study-history"
import { formatSeconds } from "@/libs/format"

/**
 * 640px 未満は 時刻・題名・結果 の 3 列で、種類の札・かかった時間・補足を題名の下の行に回す
 */
const ROW_GRID_CLASS = "grid grid-cols-[3rem_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-1 py-3.5 sm:grid-cols-[3rem_minmax(0,1fr)_auto_4.5rem_4.5rem]"

const KIND_BADGE_CLASS = "shrink-0 rounded-full border border-line-strong px-2 text-[11px] leading-5 text-fg-muted"

/**
 * 学習履歴の 1 行（読解の提出・文法の節・章末テストの採点・その日の単語帳）を、時刻・種類と題名・結果・かかった時間・補足の列で描く。
 * 行き先があれば行全体をリンクにし、無ければ（今は見えない章の文法）押せない行にする
 */
export function StudyHistoryEntryRow({ entry }: { entry: StudyHistoryEntryResponse }) {
  const href = buildStudyHistoryEntryHref(entry)
  const result = formatStudyHistoryEntryResult(entry)
  const title = getStudyHistoryEntryTitle(entry)
  const isOvertime = entry.kind === "reading" && entry.is_overtime
  const content = (
    <>
      <span className="text-xs text-fg-faint tabular-nums">{getStudyHistoryEntryTime(entry)}</span>
      <span className="flex min-w-0 items-center gap-2">
        <span className={`hidden sm:inline ${KIND_BADGE_CLASS}`}>{getStudyHistoryKindLabel(entry)}</span>
        <span className={`line-clamp-2 text-fg group-hover:text-primary-bright ${entry.kind === "reading" ? "font-reading text-[16px]" : "text-[15px]"}`}>
          {entry.kind === "reading" ? <PassageInlineText text={title} /> : title}
        </span>
      </span>
      <span className="flex items-center gap-2 text-sm text-fg tabular-nums">
        {entry.kind === "reading" && (
          <>
            <ScoreSquares results={Array.from({ length: entry.question_count }, (_, index) => index < entry.correct_count)} size="sm" />
            {entry.correct_count}/{entry.question_count}
          </>
        )}
        {result}
      </span>
      <span className="col-start-2 flex items-center gap-2 sm:col-start-auto sm:justify-end">
        <span className={`sm:hidden ${KIND_BADGE_CLASS}`}>{getStudyHistoryKindLabel(entry)}</span>
        <span className={`text-xs tabular-nums sm:text-sm ${isOvertime ? "text-wrong" : "text-fg-muted"}`}>
          {formatSeconds(getStudyHistoryEntrySeconds(entry))}
          {isOvertime && <span className="ml-1 text-[11px]">超過</span>}
        </span>
      </span>
      <span className="text-xs text-fg-faint sm:text-right">{formatStudyHistoryEntryNote(entry)}</span>
    </>
  )

  return (
    <li>
      {href === null ? (
        <div className={ROW_GRID_CLASS}>{content}</div>
      ) : (
        <Link className={`group hover:bg-surface ${ROW_GRID_CLASS} ${FOCUS_RING_CLASS}`} href={href}>
          {content}
        </Link>
      )}
    </li>
  )
}
