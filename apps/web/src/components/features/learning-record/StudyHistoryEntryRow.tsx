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
import { defineClassNames } from "@/libs/class-names"
import { formatSeconds } from "@/libs/format"

/**
 * 列の数は、画面でなく行（`li` の `@container`）の幅で決める。
 * 行が 576px 未満なら 時刻・題名 の 2 列にし、種類の札・結果・かかった時間・補足を題名の下の行に回す（題名の列を 200px 以上残すため）
 */
const ROW_GRID_CLASS = defineClassNames("grid grid-cols-[3rem_minmax(0,1fr)] items-center gap-x-4 gap-y-1 px-1 py-3.5 @xl:grid-cols-[3rem_minmax(0,1fr)_auto_4.5rem_4.5rem]")

const KIND_BADGE_CLASS = defineClassNames("shrink-0 rounded-full border border-line-strong px-2 text-[11px] leading-5 text-fg-muted")

/**
 * 学習履歴の 1 行（読解の提出・文法の節・章末テストの採点・その日の単語帳）の、時刻・種類・題名・結果・かかった時間・補足を描く。
 * 行き先があれば行全体をリンクにし、無ければ（今は見えない章の文法）押せない行にする
 */
export function StudyHistoryEntryRow({ entry }: { entry: StudyHistoryEntryResponse }) {
  const href = buildStudyHistoryEntryHref(entry)
  const result = formatStudyHistoryEntryResult(entry)
  const title = getStudyHistoryEntryTitle(entry)
  const isOvertime = entry.kind === "reading" && entry.is_overtime
  const hasResult = entry.kind === "reading" || result !== ""
  const content = (
    <>
      <span className="text-xs text-fg-faint tabular-nums">{getStudyHistoryEntryTime(entry)}</span>
      <span className="flex min-w-0 items-center gap-2">
        <span className={`hidden @xl:inline ${KIND_BADGE_CLASS}`}>{getStudyHistoryKindLabel(entry)}</span>
        <span className={`line-clamp-2 text-fg group-hover:text-primary-bright ${entry.kind === "reading" ? "font-reading text-[16px]" : "text-[15px]"}`}>
          {entry.kind === "reading" ? <PassageInlineText text={title} /> : title}
        </span>
      </span>
      {/* 行が広いときは contents にして、結果・かかった時間・補足を 3〜5 列目に置く */}
      <span className="col-start-2 flex flex-wrap items-center gap-x-3 gap-y-1 @xl:contents">
        <span className={`@xl:hidden ${KIND_BADGE_CLASS}`}>{getStudyHistoryKindLabel(entry)}</span>
        {/* 結果の無い行も、広いときは 3 列目を埋めるために残す */}
        <span className={`items-center gap-2 text-xs text-fg tabular-nums @xl:flex @xl:text-sm ${hasResult ? "flex" : "hidden"}`}>
          {entry.kind === "reading" && (
            <>
              <ScoreSquares results={Array.from({ length: entry.question_count }, (_, index) => index < entry.correct_count)} size="sm" />
              {entry.correct_count} / {entry.question_count}
            </>
          )}
          {result}
        </span>
        <span className={`text-xs tabular-nums @xl:text-right @xl:text-sm ${isOvertime ? "text-wrong" : "text-fg-muted"}`}>
          {formatSeconds(getStudyHistoryEntrySeconds(entry))}
          {isOvertime && <span className="ml-1 text-[11px]">超過</span>}
        </span>
        <span className="text-xs text-fg-faint @xl:text-right">{formatStudyHistoryEntryNote(entry)}</span>
      </span>
    </>
  )

  return (
    <li className="@container">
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
