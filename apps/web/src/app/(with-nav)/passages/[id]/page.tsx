import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { cache } from "react"

import { getPassagePathParamSchema, type GetPassageResponse } from "@repo/api-schema"

import { DifficultyMeter } from "@/components/features/passage/DifficultyMeter"
import { PassageListLink } from "@/components/features/passage/PassageListLink"
import { ResumeNotice } from "@/components/features/passage/ResumeNotice"
import { ResumeSummary } from "@/components/features/passage/ResumeSummary"
import { SourceMeta } from "@/components/features/passage/SourceMeta"
import { StartAttemptSection } from "@/components/features/passage/StartAttemptSection"
import { TechTagList } from "@/components/features/passage/TechTagList"
import { FOCUS_RING_CLASS } from "@/components/ui/focus-ring-class-name"
import { TAP_TARGET_CLASS } from "@/components/ui/tap-target-class-name"
import { passageApi } from "@/features/passage/passage.api"
import { ApiClientError } from "@/libs/api-client"
import { formatSeconds } from "@/libs/format"
import { resolveLoadedPageTitle } from "@/libs/page-title"
import { redirectIfSessionRejected } from "@/libs/session"

import { startAttemptAction } from "./actions"

type Props = {
  params: Promise<{ id: string }>
}

/**
 * 問題（rawId）の開始確認の概要を api から取得する。不正な id と api の 404（公開中でなく自分の挑戦中も無い・存在しない）は null。
 * cache で包み、同じリクエストの中では 1 回だけ取得する
 */
const loadPassage = cache(async (rawId: string): Promise<GetPassageResponse | null> => {
  const parsed = getPassagePathParamSchema.safeParse({ id: rawId })
  if (!parsed.success) return null
  try {
    return await passageApi.getDetail(parsed.data.id)
  } catch (error) {
    if (error instanceof ApiClientError && error.status === 404) return null
    throw error
  }
})

/**
 * 問題の開始確認の頁の題名（問題の題）を決める。問題が無ければ「問題が見つかりません」、読み込めなければ読み込めなかったことを題名にする
 */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return {
    title: await resolveLoadedPageTitle(loadPassage((await params).id), {
      buildTitle: (passage) => passage.title,
      notFoundTitle: "問題が見つかりません",
    }),
  }
}

/**
 * 問題の開始確認の頁。本文はまだ見せず、出典・技術タグ・題・難易度・英単語数・制限時間・設問の数と、始める前の説明（挑戦中があれば再開の知らせ）、
 * 開始（再開）のボタンを表示する。ボタンで startAttemptAction を呼ぶ。公開を終了した問題（can_start が false。api は自分の挑戦中があるときだけ返す）は、
 * 「再開する」だけを出して開始のボタンは出さない。Free の 1 日の上限に当たっている（api の daily_new_passage_limit.is_reached）なら、説明とボタンの代わりに上限の案内を出す
 */
export default async function PassageStartPage({ params }: Props) {
  const passage = await loadPassage((await params).id).catch(redirectIfSessionRejected)
  if (passage === null) notFound()

  const { attribution, can_start: canStart, daily_new_passage_limit: dailyNewPassageLimit, in_progress_attempt: inProgressAttempt } = passage

  return (
    <main className="mx-auto max-w-xl px-4 py-10 sm:py-16">
      <PassageListLink className={`inline-flex text-sm text-fg-muted hover:text-fg ${FOCUS_RING_CLASS} ${TAP_TARGET_CLASS}`}>読解の一覧に戻る</PassageListLink>

      <div className="mt-6 rounded-xl border border-line bg-surface">
        <div className="px-6 pt-6 pb-5 sm:px-8 sm:pt-8">
          {/**
            * 読み込み中の骨組みの出典の行と同じ 24px の 1 行に収め（折り返さずに出典の名前を「…」で省く）、読み込んだ後に題名が動かないようにする
            */}
          <div className="flex min-h-6 min-w-0 flex-nowrap items-center gap-x-3">
            <SourceMeta name={attribution.source_name} />
            {/**
              * タグが多い・長いときも札を縮めずにカードの中に収めるため、出典の名前に 3 割を残した幅で止め、残りは横にスクロールさせる。
              * スクロールバーが出ると行が 24px を超えるので出さない
              */}
            <TechTagList className="max-w-[70%] shrink-0 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" tags={passage.tags} />
          </div>
          <h1 className="mt-3 font-reading text-[28px] leading-tight font-semibold text-fg">{passage.title}</h1>
        </div>

        <dl className="grid grid-cols-2 border-y border-line sm:grid-cols-4">
          <div className="border-r border-line px-6 py-4 sm:px-5">
            <dt className="text-xs text-fg-muted">難易度</dt>
            <dd className="mt-1.5"><DifficultyMeter level={passage.difficulty} /></dd>
          </div>
          <div className="px-6 py-4 sm:border-r sm:border-line sm:px-5">
            <dt className="text-xs text-fg-muted">英単語数</dt>
            <dd className="mt-1 text-lg font-semibold text-fg tabular-nums">{passage.word_count}<span className="ml-1 text-sm font-normal text-fg-muted">語</span></dd>
          </div>
          <div className="border-t border-r border-line px-6 py-4 sm:border-t-0 sm:px-5">
            <dt className="text-xs text-fg-muted">制限時間</dt>
            <dd className="mt-1 text-lg font-semibold text-fg tabular-nums">{formatSeconds(passage.time_limit_seconds)}</dd>
          </div>
          <div className="border-t border-line px-6 py-4 sm:border-t-0 sm:px-5">
            <dt className="text-xs text-fg-muted">設問</dt>
            <dd className="mt-1 text-lg font-semibold text-fg tabular-nums">{passage.question_count}<span className="ml-1 text-sm font-normal text-fg-muted">問</span></dd>
          </div>
        </dl>

        {/**
          * 挑戦中が無く新しく始められない問題は api が 404 にするので、ここでは開始か再開のどちらかが必ずできる
          */}
        <StartAttemptSection
          action={startAttemptAction.bind(null, passage.id)}
          barClassName={`px-6 pb-6 sm:px-8 ${inProgressAttempt ? "max-sm:pt-2.5" : ""}`}
          isResume={inProgressAttempt !== null}
          notice={(
            <div className="px-6 py-6 sm:px-8">
              {inProgressAttempt ? (
                <ResumeNotice
                  attemptId={inProgressAttempt.id}
                  canStart={canStart}
                  expiresAt={inProgressAttempt.expires_at}
                  questionCount={passage.question_count}
                  serverNow={passage.server_now}
                  timeLimitSeconds={passage.time_limit_seconds}
                />
              ) : (
                <ul className="space-y-1.5 text-sm leading-relaxed text-fg-muted">
                  <li>「開始する」を押すとタイマーが動き、本文が表示されます。</li>
                  <li>画面を離れている間と一時停止中はタイマーが止まります。</li>
                  <li>時間が過ぎても解き続けられます（超過時間が記録されます）。</li>
                </ul>
              )}
            </div>
          )}
          reachedDailyLimit={dailyNewPassageLimit?.is_reached ? dailyNewPassageLimit.limit : null}
          summary={inProgressAttempt && (
            <ResumeSummary
              attemptId={inProgressAttempt.id}
              expiresAt={inProgressAttempt.expires_at}
              questionCount={passage.question_count}
              serverNow={passage.server_now}
              timeLimitSeconds={passage.time_limit_seconds}
            />
          )}
        />
      </div>

      <p className="mt-4 text-xs leading-relaxed text-fg-faint">
        出典：{attribution.source_name}（{attribution.license_spdx}）。一部を抜粋・改変しています。
      </p>
    </main>
  )
}
