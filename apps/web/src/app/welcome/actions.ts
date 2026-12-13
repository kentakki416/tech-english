"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"

import { updateUserGoalRequestSchema } from "@repo/api-schema"

import { learningRecordApi } from "@/features/learning-record/learning-record.api"
import { DEFAULT_STUDY_SCHEDULE_PLAN, readStudyScheduleFromFormData, type StudyScheduleFormValues } from "@/features/learning-record/study-schedule"
import { resolveSafeRedirectPath } from "@/libs/sign-in-redirect"

export type WelcomeFormState = { message: string | null }

/**
 * 初回の設定の予定を保存し、ログインの前の画面（redirectPath。同じオリジンのパスでなければホーム）へ移す。目標を保存済みなら上書きせずに移す。
 * 予定が不正なとき・api が失敗したときは失敗の文を返す
 */
const saveStudyScheduleAndRedirect = async (studySchedule: StudyScheduleFormValues, redirectPath: unknown): Promise<WelcomeFormState> => {
  const parsed = updateUserGoalRequestSchema.safeParse({ goal_text: null, study_schedule: studySchedule, target_date: null })
  if (!parsed.success) return { message: "選んだ予定を確認してください。" }

  try {
    const { goal } = await learningRecordApi.getGoal()
    /**
     * 目標の文と目標日を空で送るので、別のタブで済ませた・戻るで開き直した人の目標を消さないため
     */
    if (goal === null) await learningRecordApi.saveGoal(parsed.data)
  } catch {
    return { message: "保存に失敗しました。時間をおいて再度お試しください。" }
  }
  revalidatePath("/")
  revalidatePath("/progress")
  revalidatePath("/settings")
  /**
   * Server Action は誰でも任意の引数で呼べるので、bind した値もここで同じオリジンのパスかを確かめる
   */
  redirect(resolveSafeRedirectPath(redirectPath) ?? "/")
}

/**
 * 初回の設定で選んだ学ぶ曜日と 1 日の分数を保存し、ログインの前の画面（redirectPath。無ければホーム）へ移す。曜日を 1 つも選んでいなければ保存せずに失敗の文を返す
 */
export const saveWelcomeScheduleAction = async (redirectPath: string | null, _prev: WelcomeFormState, formData: FormData): Promise<WelcomeFormState> => {
  const studySchedule = readStudyScheduleFromFormData(formData)
  if (studySchedule === null) return { message: "学ぶ曜日を 1 つ以上選んでください。" }
  return saveStudyScheduleAndRedirect(studySchedule, redirectPath)
}

/**
 * 初回の設定を飛ばし、既定の予定（毎日、既定の 1 日の分数）を保存してログインの前の画面（redirectPath。無ければホーム）へ移す
 */
export const skipWelcomeAction = async (redirectPath: string | null, _prev: WelcomeFormState): Promise<WelcomeFormState> =>
  saveStudyScheduleAndRedirect({ daily_minutes: DEFAULT_STUDY_SCHEDULE_PLAN.dailyMinutes, weekdays: DEFAULT_STUDY_SCHEDULE_PLAN.weekdays }, redirectPath)
