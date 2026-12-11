"use server"

import "server-only"

import { revalidatePath } from "next/cache"
import { unstable_rethrow } from "next/navigation"

import { notificationApi } from "./notification.api"

/**
 * admin への通知をすべて既読にし、layout（ヘッダーの通知）を取り直させる。失敗しても画面はエラーにせず、ログに出して未読のまま残す
 */
export const markAllAsReadAction = async () => {
  try {
    await notificationApi.markAllAsRead()
  } catch (error) {
    unstable_rethrow(error)
    console.error("通知を既読にできませんでした", error)
    return
  }
  revalidatePath("/", "layout")
}
