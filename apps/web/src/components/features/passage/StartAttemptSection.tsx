"use client"

import { type ReactNode, useActionState } from "react"

import type { StartAttemptState } from "@/app/(with-nav)/passages/[id]/actions"
import { BottomActionBar } from "@/components/features/navigation/BottomActionBar"
import { DailyLimitGuidance } from "@/components/features/plan/DailyLimitGuidance"
import { SubmitButton } from "@/components/ui/SubmitButton"

type StartAttemptAction = (prev: StartAttemptState, formData: FormData) => Promise<StartAttemptState>

/**
 * 開始確認のカードの下の部分。始める前の説明（notice）と、問題の挑戦を開始する（isResume なら再開する）ボタンの区画を出す。
 * ボタンで action を送り、送信中は送信中の文言にし、action が文を返したら失敗として表示する。
 * Free の 1 日の上限に開いた時点で当たっている（reachedDailyLimit）か、開始で当たったら、説明と区画を上限の案内に替える
 */
export function StartAttemptSection({
  action,
  barClassName,
  isResume,
  notice,
  reachedDailyLimit,
  summary,
}: {
  action: StartAttemptAction
  barClassName: string
  isResume: boolean
  notice: ReactNode
  /**
   * 開いた時点で当たっている 1 日の上限（問の数）。当たっていなければ null
   */
  reachedDailyLimit: number | null
  /**
   * 区画のボタンの上に出す、再開する挑戦の残り時間など
   */
  summary?: ReactNode
}) {
  const [state, formAction] = useActionState(action, {})

  /**
   * 開いた時点で出すときは、題名から読めるようにフォーカスと画面の位置を動かさない
   */
  if (reachedDailyLimit !== null) return <DailyLimitGuidance limit={reachedDailyLimit} shouldMoveFocus={false} />
  /**
   * 押した「開始する」は案内に替わって消えるので、フォーカスを案内の見出しへ移す
   */
  if (state.limitDetail) return <DailyLimitGuidance shouldMoveFocus limit={state.limitDetail.meta.limit} />

  return (
    <>
      {notice}
      {/**
        * 題名が長いと説明が画面の下の方から始まるので、区画を説明の中に入れずに並べ、張り付く範囲を親の要素（カード）全体にする
        */}
      <BottomActionBar className={barClassName}>
        {summary}
        <form action={formAction}>
          <SubmitButton isBlock pendingLabel={isResume ? "再開しています…" : "開始しています…"} size="lg">
            {isResume ? "再開する" : "開始する"}
          </SubmitButton>
          {state.message && <p className="mt-3 text-sm text-wrong" role="alert">{state.message}</p>}
        </form>
      </BottomActionBar>
    </>
  )
}
