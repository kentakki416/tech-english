import type { VocabularyLimitNoticeContent } from "@/features/vocabulary/vocabulary-limit"

/**
 * Free の単語帳の上限に当たったことの案内（notice の見出しと文）を出す
 */
export function VocabularyLimitNotice({ className = "", notice }: { className?: string, notice: VocabularyLimitNoticeContent }) {
  return (
    <div className={`rounded-lg border border-line bg-raised px-4 py-3 text-left ${className}`}>
      <p className="text-sm font-semibold text-fg">{notice.heading}</p>
      <p className="mt-1 text-sm text-fg-muted [word-break:auto-phrase]">{notice.message}</p>
    </div>
  )
}
