import Link from "next/link"

import type { GetVocabularySummaryResponse } from "@repo/api-schema"

import { ProUpsellLink } from "@/components/features/plan/ProUpsellLink"
import { ButtonLink } from "@/components/ui/Button"
import { FOCUS_RING_CLASS } from "@/components/ui/focus-ring-class-name"
import { EmptyStateLumi } from "@/components/ui/MotionSettingLumi"
import { buildVocabularyLimitNotices, findVocabularyLimitUpsell, listVocabularyRemainingSegments, shouldShowNextDueDate } from "@/features/vocabulary/vocabulary-limit"
import { countTodayVocabularyCards, VOCABULARY_INTERVAL_LABELS, VOCABULARY_SESSION_SIZE } from "@/features/vocabulary/vocabulary-session"
import { formatDayLabel } from "@/libs/format"

import { CardStackBehind, PaperCardFront, PaperSheet, type VocabularyCard } from "./PaperCard"
import { VocabularyLimitNotice } from "./VocabularyLimitNotice"

/**
 * 単語帳の束の見た目を出し、一番上に card の表を縮めて載せる。card が無ければ「All done.」の紙を出し、isDimmed なら薄くする。読み上げと押す操作からは外す
 */
function DeckPreview({ card, isDimmed }: { card: VocabularyCard | undefined, isDimmed: boolean }) {
  return (
    <div aria-hidden className={`pointer-events-none relative mx-auto w-full max-w-[260px] pt-2 pb-7 sm:max-w-[320px] ${isDimmed ? "opacity-45 saturate-50" : ""}`}>
      <div className="relative h-[164px] rotate-[-2deg] sm:h-[200px]">
        <CardStackBehind count={2} />
        <PaperSheet className="absolute inset-0">
          {card ? (
            <div className="h-[161.3%] w-[161.3%] origin-top-left scale-[0.62]">
              <PaperCardFront card={card} />
            </div>
          ) : (
            <div className="grid h-full place-items-center font-reading text-lg text-ink-muted italic">All done.</div>
          )}
        </PaperSheet>
      </div>
    </div>
  )
}

/**
 * 数の項目を、名前（label）の下に大きな数と単位で出す
 */
function CountStat({ label, unit, value }: { label: string, unit: string, value: number }) {
  return (
    <div>
      <p className="text-xs text-fg-muted">{label}</p>
      <p className="mt-1 text-2xl font-semibold text-fg tabular-nums">
        {value}
        <span className="ml-1 text-sm font-normal text-fg-muted">{unit}</span>
      </p>
    </div>
  )
}

/**
 * 単語帳のトップの区画を出す。今日の復習と新しい単語の数と、1 回分を始めるボタン（今日の分が終わっていれば次の復習の日と読解の一覧への案内）、
 * 最初のカードの見本、復習中・定着した単語の数と単語の一覧へのリンク、復習の間隔を並べる。新しい単語を 1 日の上限まで出し終えた日は、明日また出ることを添える。
 * Free は 1 回分を始められるときに単語帳の上限の残りの数を出し、上限で今日出せないカードがあれば上限の案内と、区画の最後に Pro の案内を出す。
 * 単語が 1 つも無ければ、単語の増やし方と読解の一覧への案内だけを出す
 */
export function VocabularySummaryPanel({ firstCard, summary }: { firstCard: VocabularyCard | undefined, summary: GetVocabularySummaryResponse }) {
  const todayCardCount = Math.min(countTodayVocabularyCards(summary), VOCABULARY_SESSION_SIZE)
  const hasAnyWord = todayCardCount > 0 || summary.learning_count > 0 || summary.mastered_count > 0
  const limitNotices = buildVocabularyLimitNotices(summary.blocking_limits)
  const limitUpsell = findVocabularyLimitUpsell(summary.blocking_limits)
  const remainingSegments = listVocabularyRemainingSegments(summary)

  if (!hasAnyWord) {
    return (
      <section className="mt-8 flex flex-col items-center gap-3 rounded-xl border border-line bg-surface px-6 py-6 text-center sm:flex-row sm:gap-6 sm:text-left">
        <EmptyStateLumi pose="read" />
        <div>
          <h2 className="text-base font-semibold text-fg">まだ単語がありません</h2>
          <p className="mt-2 text-sm leading-relaxed text-fg-muted">
            問題を解くと、読んだ本文の単語と調べた単語がここに並びます。
            <br />
            解答中に単語をタップして意味を調べると、その単語から先に出ます。
          </p>
          <ButtonLink className="mt-5" href="/passages">読解の一覧へ</ButtonLink>
        </div>
      </section>
    )
  }

  return (
    <>
      <section className="mt-8 grid items-center gap-8 overflow-hidden rounded-xl border border-line bg-surface px-6 py-7 md:grid-cols-[minmax(0,1fr)_minmax(0,320px)] md:px-8">
        <div>
          <h2 className="text-sm font-medium text-fg-muted">今日の分</h2>
          {todayCardCount > 0 ? (
            <>
              <div className="mt-3 flex gap-8">
                <CountStat label="今日の復習" unit="枚" value={summary.today_review_count} />
                <CountStat label="新しい単語" unit="語" value={summary.today_new_count} />
              </div>
              {summary.new_words_resume_tomorrow && <p className="mt-3 text-sm text-fg-muted">新しい単語は明日また出ます。今日は復習だけです。</p>}
              {limitNotices.map(notice => <VocabularyLimitNotice key={notice.heading} className="mt-3" notice={notice} />)}
              {/**
                * 区切りごとに折り返さない塊にして、語の途中（「カー」「ド」など）で折り返さないようにする
                */}
              {remainingSegments.length > 0 && (
                <p className="mt-3 text-xs text-fg-muted">
                  {remainingSegments.map(segment => <span key={segment} className="inline-block">{segment}</span>)}
                </p>
              )}
              <ButtonLink className="mt-6" href="/vocabulary/session">
                はじめる
                <span className="font-normal opacity-80">（{todayCardCount} 枚）</span>
              </ButtonLink>
              <p className="mt-3 text-xs text-fg-faint">1〜2 分で終わります。途中でやめても、答えた分は残ります。</p>
            </>
          ) : (
            <>
              <p className="mt-3 text-lg font-semibold text-fg">今日の分は終わりました</p>
              {summary.new_words_resume_tomorrow && <p className="mt-1 text-sm text-fg-muted">新しい単語は明日また出ます。</p>}
              {summary.next_due_date && shouldShowNextDueDate(summary.blocking_limits) && (
                <p className="mt-1 text-sm text-fg-muted">
                  次の復習は <span className="text-fg">{formatDayLabel(summary.next_due_date)}</span> です。
                </p>
              )}
              {limitNotices.map(notice => <VocabularyLimitNotice key={notice.heading} className="mt-3" notice={notice} />)}
              {/**
                * 上限で止まっている日に「単語を増やす」と書くと、単語が足りないように読める
                */}
              <ButtonLink className="mt-5" href="/passages" variant="secondary">
                {summary.new_words_resume_tomorrow || summary.blocking_limits.vocabulary_cards ? "読解の一覧へ" : "問題を解いて単語を増やす"}
              </ButtonLink>
            </>
          )}
          {/**
            * 読解の上限の案内と同じく、無料でできること（1 回分・読解の一覧）の後に控えめに出す
            */}
          {limitUpsell && (
            <div className="mt-6 border-t border-line pt-5">
              <ProUpsellLink upsell={limitUpsell} />
            </div>
          )}
        </div>
        <DeckPreview card={todayCardCount > 0 ? firstCard : undefined} isDimmed={todayCardCount === 0} />
      </section>

      <section className="mt-8 grid gap-6 border-t border-line pt-6 sm:grid-cols-[auto_minmax(0,1fr)] sm:gap-12">
        <div>
          <div className="flex gap-8">
            <CountStat label="復習中" unit="語" value={summary.learning_count} />
            <CountStat label="定着した単語" unit="語" value={summary.mastered_count} />
          </div>
          <Link
            className={`mt-1 inline-flex min-h-11 items-center text-sm font-medium text-fg underline decoration-line-strong underline-offset-4 hover:decoration-primary ${FOCUS_RING_CLASS}`}
            href="/vocabulary/words"
          >
            単語の一覧を見る
          </Link>
        </div>
        <div>
          <p className="text-xs text-fg-muted">復習の間隔</p>
          <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-fg">
            <span className="text-fg-muted">覚えた</span>
            {VOCABULARY_INTERVAL_LABELS.map(label => (
              <span key={label} className="flex items-center gap-2">
                <span aria-hidden className="text-fg-faint">→</span>
                {label}
              </span>
            ))}
            <span aria-hidden className="text-fg-faint">→</span>
            <span className="text-primary">定着した単語</span>
          </p>
          <p className="mt-1 text-xs text-fg-faint">「まだ」を付けたカードは翌日にもう一度出ます。</p>
        </div>
      </section>
    </>
  )
}
