import type { Metadata } from "next"
import Link from "next/link"

import { CharacterMotionSwitch } from "@/components/features/character-motion/CharacterMotionSwitch"
import { GoalForm } from "@/components/features/learning-record/GoalForm"
import { TimezoneSelect } from "@/components/features/learning-record/TimezoneSelect"
import { SoundEffectSwitch } from "@/components/features/sound-effect/SoundEffectSwitch"
import { ButtonLink } from "@/components/ui/Button"
import { FOCUS_RING_CLASS } from "@/components/ui/focus-ring-class-name"
import { SubmitButton } from "@/components/ui/SubmitButton"
import { logoutAction } from "@/features/auth/auth.actions"
import { learningRecordApi } from "@/features/learning-record/learning-record.api"
import { LEGAL_DOCUMENTS } from "@/features/legal/legal-documents"
import { buildPlanPageHref } from "@/features/plan/plan-page"
import { getUser } from "@/features/user/get-user"
import { groupTimezoneOptions } from "@/features/user/timezone-options"
import { redirectIfSessionRejected } from "@/libs/session"

import { saveGoalAction, updateCharacterMotionAction, updateTimezoneAction } from "./actions"

export const metadata: Metadata = {
  title: "設定",
}

/**
 * 設定の画面。目標のフォーム（保存で saveGoalAction）、タイムゾーンの選択（変えると updateTimezoneAction）、効果音のスイッチ、
 * キャラクターの動きを止めるスイッチ（切り替えると updateCharacterMotionAction）、リマインダーの案内、プランの画面へのリンク、
 * ログアウトのボタン（logoutAction）、法務の文書へのリンク、アカウントの削除の画面へのリンクを表示する
 */
export default async function SettingsPage() {
  const [user, { goal }] = await Promise.all([getUser(), learningRecordApi.getGoal()]).catch(redirectIfSessionRejected)

  return (
    <main className="mx-auto max-w-2xl px-4 py-8 sm:px-6 sm:py-10">
      <h1 className="text-xl font-semibold text-fg">設定</h1>
      <div className="mt-8 space-y-10">
        <section aria-labelledby="goal-heading">
          <h2 className="text-base font-semibold text-fg" id="goal-heading">目標と予定</h2>
          <p className="mt-1 text-sm text-fg-muted">予定から出す週の目標はホームと進捗に、目標と目標日は進捗に表示します。目標と目標日は空欄にできます。</p>
          <GoalForm action={saveGoalAction} goal={goal} />
        </section>

        <section aria-labelledby="timezone-heading">
          <h2 className="text-base font-semibold text-fg" id="timezone-heading">タイムゾーン</h2>
          <p className="mt-1 text-sm text-fg-muted">学習した日付はこのタイムゾーンで決まります。変えても、記録済みの日付は動きません。</p>
          <TimezoneSelect action={updateTimezoneAction} initialTimezone={user.timezone} timezoneGroups={groupTimezoneOptions(user.timezone, Intl.supportedValuesOf("timeZone"))} />
        </section>

        <section aria-labelledby="sound-effect-heading">
          <h2 className="text-base font-semibold text-fg" id="sound-effect-heading">効果音</h2>
          <p className="mt-1 text-sm text-fg-muted">答えたとき・学習を終えたとき・ホームでルミが跳ぶときの音です。学習中の画面の上のボタンと同じ設定で、この端末のブラウザに保存します。</p>
          <SoundEffectSwitch />
        </section>

        <section aria-labelledby="character-motion-heading">
          <h2 className="text-base font-semibold text-fg" id="character-motion-heading">キャラクターの動き</h2>
          <p className="mt-1 text-sm text-fg-muted">オンにすると、ルミのまばたきや揺れを止め、どの画面でも止まった絵で出します。この端末のブラウザに保存します。</p>
          <CharacterMotionSwitch action={updateCharacterMotionAction} />
        </section>

        <section aria-labelledby="reminder-heading">
          <h2 className="text-base font-semibold text-fg" id="reminder-heading">リマインダー</h2>
          <p className="mt-1 text-sm text-fg-muted">学習のリマインダーはモバイルアプリの設定画面で設定できます。</p>
        </section>

        <section aria-labelledby="plan-heading">
          <h2 className="text-base font-semibold text-fg" id="plan-heading">プラン</h2>
          <p className="mt-1 text-sm text-fg-muted">今のプランと、Free と Pro のちがいを見られます。</p>
          <ButtonLink className="mt-4" href={buildPlanPageHref("settings")} variant="secondary">プランを見る</ButtonLink>
        </section>

        <section aria-labelledby="account-heading">
          <h2 className="text-base font-semibold text-fg" id="account-heading">アカウント</h2>
          <form action={logoutAction}>
            <SubmitButton className="mt-4" pendingLabel="ログアウトしています…" variant="secondary">ログアウト</SubmitButton>
          </form>
        </section>

        <section aria-labelledby="legal-heading">
          <h2 className="text-base font-semibold text-fg" id="legal-heading">規約とポリシー</h2>
          <ul className="mt-2">
            {LEGAL_DOCUMENTS.map(document => (
              <li key={document.slug}>
                <Link className={`inline-flex min-h-11 items-center rounded-sm text-sm text-fg-muted underline underline-offset-4 hover:text-fg ${FOCUS_RING_CLASS}`} href={document.href}>
                  {document.title}
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="danger-heading" className="rounded-xl border border-wrong/40">
          <h2 className="border-b border-wrong/30 px-5 py-3 text-base font-semibold text-wrong" id="danger-heading">危険な操作</h2>
          <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
            <div>
              <p className="text-sm text-fg">アカウントを削除する</p>
              <p className="mt-1 text-xs text-fg-muted">学習の記録・目標・リマインダーの設定がすべて削除され、元に戻せません。</p>
            </div>
            <Link
              className={`grid h-11 place-items-center rounded-lg border border-wrong/60 px-4 text-sm text-wrong hover:bg-wrong-wash ${FOCUS_RING_CLASS}`}
              href="/settings/delete-account"
            >
              アカウントを削除
            </Link>
          </div>
        </section>
      </div>
    </main>
  )
}
