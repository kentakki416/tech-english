"use client"

import { type ReactNode, type Ref, useActionState, useRef, useState } from "react"
import { flushSync } from "react-dom"

import type { WelcomeFormState } from "@/app/welcome/actions"
import { StudyDailyMinutesPicker, StudyWeekdayPicker } from "@/components/features/learning-record/StudySchedulePicker"
import { BottomActionBar } from "@/components/features/navigation/BottomActionBar"
import { Button } from "@/components/ui/Button"
import { IconButton } from "@/components/ui/IconButton"
import type { LumiPose } from "@/components/ui/lumi-poses"
import { MotionSettingLumi } from "@/components/ui/MotionSettingLumi"
import { ProgressBar } from "@/components/ui/ProgressBar"
import { SubmitButton } from "@/components/ui/SubmitButton"
import { DEFAULT_STUDY_SCHEDULE_PLAN, formatWeeklyStudyPlan } from "@/features/learning-record/study-schedule"

type WelcomeAction = (prev: WelcomeFormState, formData: FormData) => Promise<WelcomeFormState>

type WelcomeStep = "minutes" | "weekdays"

/**
 * ルミと、問いかけ（children）の吹き出しを並べる。問いかけは、スクリプトからフォーカスを移せる見出しにする
 */
function LumiQuestion({ children, headingId, headingRef, pose }: {
  children: ReactNode
  headingId: string
  headingRef: Ref<HTMLHeadingElement>
  pose: LumiPose
}) {
  return (
    <div className="flex items-center gap-3 sm:gap-5">
      <MotionSettingLumi isEager className="size-18 sm:size-28" pose={pose} size={112} />
      <div className="relative min-w-0 flex-1 rounded-2xl border-2 border-line-strong bg-surface px-4 py-3 before:absolute before:top-1/2 before:left-[-7px] before:size-3 before:-translate-y-1/2 before:rotate-45 before:border-b-2 before:border-l-2 before:border-line-strong before:bg-surface sm:px-5 sm:py-4">
        <h1 ref={headingRef} className="text-[17px] leading-snug font-bold text-balance text-fg outline-none [word-break:auto-phrase] sm:text-xl" id={headingId} tabIndex={-1}>
          {children}
        </h1>
      </div>
    </div>
  )
}

/**
 * 初回の設定を 2 つの画面で出す。1 つ目で 1 日の分数、2 つ目で学ぶ曜日を選ばせ、「はじめる」で saveAction に送って保存する（成功するとホームへ移る）。
 * 上のバーの「スキップ」は skipAction で既定の予定を保存する。どちらも失敗したら失敗の文を出す
 */
export function WelcomeSetup({ saveAction, skipAction }: { saveAction: WelcomeAction, skipAction: WelcomeAction }) {
  const [step, setStep] = useState<WelcomeStep>("minutes")
  const [plan, setPlan] = useState(DEFAULT_STUDY_SCHEDULE_PLAN)
  const [saveState, saveFormAction] = useActionState(saveAction, { message: null })
  const [skipState, skipFormAction] = useActionState(skipAction, { message: null })
  const minutesHeadingRef = useRef<HTMLHeadingElement>(null)
  const weekdaysHeadingRef = useRef<HTMLHeadingElement>(null)
  const isWeekdayStep = step === "weekdays"
  const canStart = plan.weekdays.length > 0
  const errorMessage = saveState.message ?? skipState.message

  /**
   * nextStep の画面に切り替え、その問いかけへフォーカスを移す
   */
  const moveToStep = (nextStep: WelcomeStep) => {
    /**
     * 押したボタンは切り替えで消え、フォーカスが行き場を失うので、新しい画面の問いかけを読み上げさせる。
     * 隠している画面の見出しにはフォーカスできないので、画面を出してから移す
     */
    flushSync(() => setStep(nextStep))
    const headingRef = nextStep === "weekdays" ? weekdaysHeadingRef : minutesHeadingRef
    headingRef.current?.focus()
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="mx-auto flex h-16 w-full max-w-2xl shrink-0 items-center gap-2 px-2 sm:gap-4 sm:px-4">
        {isWeekdayStep ? (
          <IconButton label="前の質問に戻る" onClick={() => moveToStep("minutes")}>
            <svg aria-hidden className="size-5" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.4" viewBox="0 0 24 24">
              <path d="M15 18l-6-6 6-6" />
            </svg>
          </IconButton>
        ) : (
          <span aria-hidden className="size-11 shrink-0" />
        )}
        <ProgressBar className="flex-1" label="はじめの設定の進み" value={isWeekdayStep ? 1 : 0.5} />
        <form action={skipFormAction}>
          <SubmitButton pendingLabel="保存しています…" size="sm" variant="ghost">スキップ</SubmitButton>
        </form>
      </header>
      {/**
        * 640px 未満は幅を絞らず、張り付く区画が頁の左右の余白（px-4）の分だけ広がって画面の端まで届くようにする
        */}
      <form action={saveFormAction} className="mx-auto flex w-full flex-1 flex-col px-4 pt-4 sm:max-w-xl sm:pt-10">
        {/**
          * 画面に出ていない方の選択も送るので、描かずに外すのではなく hidden で隠す
          */}
        <div className="flex-1 pb-8">
          <section hidden={isWeekdayStep}>
            <LumiQuestion headingId="welcome-minutes-heading" headingRef={minutesHeadingRef} pose="cheer">
              ようこそ！ <span className="whitespace-nowrap">1 日</span>に何分くらい学びますか？
            </LumiQuestion>
            <p className="mt-6 mb-4 text-sm text-fg-muted">あとから設定の画面でいつでも変えられます。</p>
            <StudyDailyMinutesPicker labelledBy="welcome-minutes-heading" value={plan.dailyMinutes} onChange={dailyMinutes => setPlan({ ...plan, dailyMinutes })} />
          </section>
          <section hidden={!isWeekdayStep}>
            <LumiQuestion headingId="welcome-weekdays-heading" headingRef={weekdaysHeadingRef} pose="encourage">
              どの曜日に学びますか？
            </LumiQuestion>
            <p className="mt-6 mb-3 text-sm text-fg-muted">選んだ曜日と分数から週の目標を決めます。予定はあとから設定の画面で変えられます。</p>
            <StudyWeekdayPicker labelledBy="welcome-weekdays-heading" value={plan.weekdays} onChange={weekdays => setPlan({ ...plan, weekdays })} />
            <p className={`mt-4 text-sm ${canStart ? "text-fg" : "text-wrong"}`}>
              {canStart ? formatWeeklyStudyPlan(plan) : "学ぶ曜日を 1 つ以上選んでください。"}
            </p>
          </section>
        </div>
        <BottomActionBar className="max-sm:-mx-4 max-sm:px-4 sm:flex sm:flex-col sm:items-end sm:pb-10" placement="page-bottom">
          {errorMessage !== null && <p className="mb-3 text-sm text-wrong" role="alert">{errorMessage}</p>}
          {/**
            * key を分ける。同じ button を type だけ変えて使い回すと、「続ける」を押した同じクリックで送信まで進むため
            */}
          {isWeekdayStep ? (
            <SubmitButton key="start" className="w-full sm:w-56" disabled={!canStart} pendingLabel="保存しています…" size="lg">
              はじめる
            </SubmitButton>
          ) : (
            <Button key="next" className="w-full sm:w-56" size="lg" onClick={() => moveToStep("weekdays")}>続ける</Button>
          )}
        </BottomActionBar>
      </form>
    </div>
  )
}
