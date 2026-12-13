"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"

import { updateUserGoalRequestSchema, updateUserRequestSchema } from "@repo/api-schema"

import { saveIsCharacterMotionStopped } from "@/features/character-motion/character-motion-cookie"
import { learningRecordApi } from "@/features/learning-record/learning-record.api"
import { readStudyScheduleFromFormData } from "@/features/learning-record/study-schedule"
import { userApi } from "@/features/user/user.api"

export type GoalFormState = { message?: string, status: "error" | "idle" | "saved" }

export type UpdateTimezoneResult = { status: "error" | "saved" }

export type UpdateCharacterMotionResult = { status: "error" | "saved" }

/**
 * フォームの値を、前後の空白を除いた文字にする。空欄・空白だけ・文字でない値は null にする（api は空文字を受け付けない）
 */
const convertBlankToNull = (value: FormDataEntryValue | null): string | null =>
  typeof value === "string" && value.trim() !== "" ? value.trim() : null

/**
 * 設定の目標のフォームの値（目標・目標日・学ぶ曜日と 1 日の分数）を api に保存し、ホーム・進捗・設定を描き直させる。
 * 曜日を 1 つも選んでいなければ予定を null（予定なし）にする。入力が不正なとき・api が失敗したときは失敗の文を返す
 */
export const saveGoalAction = async (_prev: GoalFormState, formData: FormData): Promise<GoalFormState> => {
  const parsed = updateUserGoalRequestSchema.safeParse({
    goal_text: convertBlankToNull(formData.get("goal_text")),
    study_schedule: readStudyScheduleFromFormData(formData),
    target_date: convertBlankToNull(formData.get("target_date")),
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

/**
 * 設定の「キャラクターの動きを止める」のオン・オフ（isStopped）をこの端末のブラウザの cookie に保存し、全部の画面を描き直させる。
 * 値が boolean でなければ保存せずに error を返す
 */
export const updateCharacterMotionAction = async (isStopped: boolean): Promise<UpdateCharacterMotionResult> => {
  /**
   * 引数はクライアントから届くので検証する
   */
  const parsed = z.boolean().safeParse(isStopped)
  if (!parsed.success) return { status: "error" }

  await saveIsCharacterMotionStopped(parsed.data)
  /**
   * cookie はナビのある画面・読解・章末テスト・単語帳・はじめの設定の layout がそれぞれ読むので、全部の layout を描き直させる
   */
  revalidatePath("/", "layout")
  return { status: "saved" }
}
