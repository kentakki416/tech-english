import Link from "next/link"

import type { LearningRecordAttemptResponse } from "@repo/api-schema"

import { PassageInlineText } from "@/components/features/passage/PassageInlineText"
import { ScoreSquares } from "@/components/ui/ScoreSquares"
import { TAP_TARGET_CLASS } from "@/components/ui/tap-target-class-name"
import { formatSeconds } from "@/libs/format"

/**
 * 最近の挑戦を、題名・正誤のマス・正解数・かかった時間の行で並べる。行を押すとその挑戦の結果画面へ、「すべて見る」で挑戦の履歴へ進む
 */
export function RecentAttempts({ attempts }: { attempts: LearningRecordAttemptResponse[] }) {
  return (
    <section className="p-5">
      <div className="flex items-baseline justify-between">
        <h2 className="text-sm text-fg-muted">最近の挑戦</h2>
        <Link className={`text-xs text-fg-muted hover:text-fg ${TAP_TARGET_CLASS}`} href="/progress/history">すべて見る</Link>
      </div>
      {/* 「すべて見る」の押せる範囲は 44px のままで、文字が小さいほど下へ広く出る。根の文字が 12px でも 1 行目のリンクと重ならない間を px で取る */}
      <ul className="mt-[16px] divide-y divide-line">
        {attempts.map(attempt => (
          <li key={attempt.id}>
            <Link className="block py-2.5 hover:text-primary-bright" href={`/attempts/${attempt.id}/result`}>
              <span className="block truncate font-reading text-[15px] text-fg"><PassageInlineText text={attempt.title} /></span>
              <span className="mt-1 flex items-center gap-2 text-xs text-fg-muted tabular-nums">
                <ScoreSquares
                  results={Array.from({ length: attempt.question_count }, (_, index) => index < attempt.correct_count)}
                  size="sm"
                />
                {attempt.correct_count} / {attempt.question_count}
                <span className="ml-auto">{formatSeconds(attempt.elapsed_seconds)}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
