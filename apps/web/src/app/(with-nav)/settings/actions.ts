"use server"

import { revalidatePath } from "next/cache"

import { updateUserGoalRequestSchema, updateUserRequestSchema } from "@repo/api-schema"

import { learningRecordApi } from "@/features/learning-record/learning-record.api"
import { userApi } from "@/features/user/user.api"

export type GoalFormState = { message?: string, status: "error" | "idle" | "saved" }

export type UpdateTimezoneResult = { status: "error" | "saved" }

/**
 * フォームの値を、前後の空白を除いた文字にする。空欄・空白だけ・文字でない値は null にする（api は空文字を受け付けない）
 */
const convertBlankToNull = (value: FormDataEntryValue | null): string | null =>
  typeof value === "string" && value.trim() !== "" ? value.trim() : null

/**
 * 設定の目標のフォームの値（目標・目標日・週の目標の指標と値）を api に保存し、ホーム・進捗・設定を描き直させる。
 * 週の目標の指標が「設定しない」なら指標と値を null にする。入力が不正なとき・api が失敗したときは失敗の文を返す
 */
export const saveGoalAction = async (_prev: GoalFormState, formData: FormData): Promise<GoalFormState> => {
  const weeklyMetric = formData.get("weekly_metric")
  const parsed = updateUserGoalRequestSchema.safeParse({
    goal_text: convertBlankToNull(formData.get("goal_text")),
    target_date: convertBlankToNull(formData.get("target_date")),
    weekly_metric: weeklyMetric === "none" ? null : weeklyMetric,
    weekly_target: weeklyMetric === "none" ? null : Number(formData.get("weekly_target")),
  })
  if (!parsed.success) return { message: "入力内容を確認してください。", status: "error" }

  try {
    await learningRecordApi.saveGoal(parsed.data)
  } catch {
    return { message: "保存に失敗しました。時間をおいて再度お試しください。", status: "error" }
  }
  revalidatePath("/")
  revalidatePath("/progress")
  revalidatePath("/settings")
  return { status: "saved" }
}

/**
 * 自分のタイムゾーンを api で変え、ホーム・進捗・設定を描き直させる。記録済みの学習日は動かない（「今日」「今週」の求め方だけが変わる）。
 * タイムゾーンが不正なとき・api が失敗したときは error を返す
 */
export const updateTimezoneAction = async (timezone: string): Promise<UpdateTimezoneResult> => {
  /**
   * 引数はクライアントから届くので検証する
   */
  const parsed = updateUserRequestSchema.safeParse({ timezone })
  if (!parsed.success) return { status: "error" }

  try {
    await userApi.updateTimezone(parsed.data.timezone)
  } catch {
    return { status: "error" }
  }
  revalidatePath("/")
  revalidatePath("/progress")
  revalidatePath("/settings")
  return { status: "saved" }
}
