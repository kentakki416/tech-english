import "server-only"

import { cookies } from "next/headers"

/**
 * 設定の「キャラクターの動きを止める」を、この端末のブラウザに覚えておく cookie。止めるときだけ置き、動かすときは消す
 */
const CHARACTER_MOTION_COOKIE = "app_character_motion"
const CHARACTER_MOTION_STOPPED_VALUE = "still"

/**
 * ブラウザが受け付ける cookie の期限の上限（Chrome の 400 日）
 */
const CHARACTER_MOTION_COOKIE_MAX_AGE = 60 * 60 * 24 * 400

/**
 * この端末のブラウザで「キャラクターの動きを止める」がオンかを、cookie から返す
 */
export const readIsCharacterMotionStopped = async (): Promise<boolean> => {
  const cookieStore = await cookies()
  return cookieStore.get(CHARACTER_MOTION_COOKIE)?.value === CHARACTER_MOTION_STOPPED_VALUE
}

/**
 * 「キャラクターの動きを止める」のオン・オフを cookie に保存する。オフなら cookie を消す。
 * cookie を書き換えるので、Server Action と Route Handler でだけ呼べる
 */
export const saveIsCharacterMotionStopped = async (isStopped: boolean): Promise<void> => {
  const cookieStore = await cookies()
  if (!isStopped) {
    cookieStore.delete(CHARACTER_MOTION_COOKIE)
    return
  }
  /**
   * 画面に出す値はサーバーが読んで渡すので、ブラウザの JS からは読ませない
   */
  cookieStore.set(CHARACTER_MOTION_COOKIE, CHARACTER_MOTION_STOPPED_VALUE, {
    httpOnly: true,
    maxAge: CHARACTER_MOTION_COOKIE_MAX_AGE,
    path: "/",
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  })
}
