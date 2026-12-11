import { Alert } from "react-native"

import type { UpdateUserReminderRequest } from "@repo/api-schema"

import { studyReminderApi } from "./study-reminder.api"
import {
  cancelScheduledStudyReminders,
  dismissPresentedStudyReminders,
  fetchNotificationPermission,
  isNotificationPermissionGranted,
  type NotificationPermission,
  rescheduleStudyReminders,
} from "./study-reminder.notification"
import { useStudyReminderStore } from "./study-reminder.store"

/**
 * 取得・保存を 1 つずつ実行する直列キュー。
 * 同期と保存が並行すると「取り消し → 予約」が交互に走り、古い設定の予約が残るため
 */
let queue: Promise<void> = Promise.resolve()

/**
 * まだ PUT していない最新の変更。連打されたら最後の値だけを送る
 */
let pendingSave: UpdateUserReminderRequest | null = null

/**
 * オンにして通知の許可を待っている間。編集中として扱い、取得・保存の結果で画面の値を戻さない
 * （Android は許可のダイアログで AppState が background → active になり、待っている間に前面復帰の同期が走る）
 */
let isAwaitingPermission = false

/**
 * ログアウト・ログイン切れのたびに進める世代。キューの処理は積んだときの世代を持ち、世代が変わっていたら
 * （await から戻ったときを含む）結果を反映せず予約もしない。取り消しをキューの前の処理を待たずに行うため
 */
let generation = 0

/**
 * task を直列キューの最後に積み、前の処理が終わってから実行する。task の結果を返し、task が失敗してもキューの後ろの処理は続ける
 */
const runSerially = async (task: () => Promise<void>): Promise<void> => {
  const queuedTask = queue.then(task)
  queue = queuedTask.catch(() => undefined)
  return queuedTask
}

/**
 * 今の世代を覚え、世代が変わるまでの間だけ true を返す関数を作る
 */
const captureGeneration = (): (() => boolean) => {
  const captured = generation
  return () => captured === generation
}

/**
 * まだ送っていない変更があるか、オンにして通知の許可を待っている間かを判定する
 */
const isEditing = (): boolean => pendingSave !== null || isAwaitingPermission

/**
 * 通知が許可されていれば、最後に API と一致した値（savedSetting）で学習のリマインダーの予約を作り直す。
 * 許可されていない、または savedSetting が無い（このログインでまだ取得も保存もできていない）なら予約に触れない
 */
const rescheduleWithSavedSetting = async (permission: NotificationPermission | null): Promise<void> => {
  const { savedSetting } = useStudyReminderStore.getState()
  if (!savedSetting || !isNotificationPermissionGranted(permission)) return
  await rescheduleStudyReminders(savedSetting, permission)
}

/**
 * 直列キューの順番が来たら、通知の権限と学習のリマインダーの設定を読み直して store に反映し、この端末の予約を作り直す。
 * 取得に失敗したら（オフライン・timeout）、savedSetting で予約を作り直してから取得のエラーを投げる。途中で世代が変わったら反映も予約もしない
 */
export const refreshStudyReminders = async (): Promise<void> => {
  const isCurrent = captureGeneration()
  return runSerially(async () => {
    if (!isCurrent()) return
    /**
     * 権限は取得より先に読んで反映する（オフラインで取得に失敗しても、OS の設定で許可したら案内を消す）
     */
    const permission = await fetchNotificationPermission()
    if (!isCurrent()) return
    useStudyReminderStore.getState().setPermission(permission)
    const setting = await studyReminderApi.get().catch(async (error: unknown) => {
      /**
       * 拒否中（予約 0 件）に OS の設定で許可し、オフライン（または取得の timeout）で前面に戻したとき、
       * 案内は消えたのに予約が 0 件のままにならないようにするため（許可済みで予約がある場合も同じ値で作り直すだけ）
       */
      if (isCurrent()) await rescheduleWithSavedSetting(permission)
      throw error
    })
    if (!isCurrent()) return
    useStudyReminderStore.getState().applyFetchedSetting(setting, permission, isEditing())
    await rescheduleStudyReminders(setting, permission)
  })
}

/**
 * 学習のリマインダーの設定を保存する。画面の値を先に変え、キューの順番が来たら最後の値だけを PUT する（キューに積まれた古い保存は何もしない）。
 * 保存できたら予約を作り直し、失敗したら画面の値を戻してアラートを出す
 */
export const saveStudyReminder = async (setting: UpdateUserReminderRequest): Promise<void> => {
  useStudyReminderStore.getState().editSetting(setting)
  pendingSave = setting
  const isCurrent = captureGeneration()
  return runSerially(async () => {
    const settingToSave = pendingSave
    if (!isCurrent() || !settingToSave) return
    pendingSave = null
    const savedSetting = await studyReminderApi.put(settingToSave).catch((error: unknown) => {
      console.warn("Failed to save study reminder:", error)
      return null
    })
    /**
     * 送っている間にログアウトした・ログインが切れたなら、結果も「保存できませんでした」も出さない
     */
    if (!isCurrent()) return
    /**
     * 送っている間に次の変更が来ていれば、画面の値はそのまま（古い値に戻すと連打の途中で表示が巻き戻り、
     * 次の「＋」がその値から計算される）。失敗の扱いも次の保存の結果に任せる
     */
    const isEditingNext = isEditing()
    if (!savedSetting) {
      if (isEditingNext) return
      useStudyReminderStore.getState().revertSetting()
      Alert.alert("保存できませんでした", "通信できる状態で、もう一度お試しください。")
      return
    }
    useStudyReminderStore.getState().applySavedSetting(savedSetting, isEditingNext)
    const permission = await fetchNotificationPermission()
    if (!isCurrent()) return
    await rescheduleStudyReminders(savedSetting, permission)
  })
}

/**
 * task を実行し、その間をオンにして通知の許可を待っている間（編集中）として扱う。task の結果を返す
 */
export const runWhileAwaitingPermission = async <T>(task: () => Promise<T>): Promise<T> => {
  isAwaitingPermission = true
  try {
    return await task()
  } finally {
    isAwaitingPermission = false
  }
}

/**
 * 別のユーザーがこの端末でログインしたときに前のユーザーのリマインダーを残さないよう、この端末の学習のリマインダーの予約と、
 * 通知センターに届き済みのリマインダーをすべて消して store を空にする。世代を進め、キューに残った処理の結果は反映させない
 */
export const clearStudyReminders = async (): Promise<void> => {
  generation += 1
  pendingSave = null
  /**
   * 取り消しに失敗しても前のユーザーの設定を画面に残さない
   */
  useStudyReminderStore.getState().reset()
  /**
   * 前の処理は世代が変わるので結果を反映しないが、予約し直している途中だった処理が後から足した予約も消えるよう、
   * キューの最後でももう一度取り消す（こちらは待たない）
   */
  runSerially(cancelScheduledStudyReminders).catch((error: unknown) => console.warn("Failed to cancel study reminders:", error))
  /**
   * キューの前の処理は待たない（応答の無い通信の後ろで待つと、ログアウト・アカウント削除が終わらない）
   */
  await Promise.all([cancelScheduledStudyReminders(), dismissPresentedStudyReminders()])
}

/**
 * この端末の学習のリマインダーの予約をすべて取り消す。clearStudyReminders と同じく、キューの前の処理は待たずに取り消し、
 * キューの最後でももう一度取り消す。store には触れない
 */
export const cancelStudyRemindersOnSignIn = async (): Promise<void> => {
  /**
   * 強制ログアウトでは予約を残すので、そのあと別のユーザーがログインして最初の取得に失敗すると、前のユーザーの予約が残るため取り消す。
   * 同じユーザーでも次の同期（取得の成功）で作り直される。ログイン後の同期はキューのこの取り消しの後ろに積まれる。
   * store はログインしていない間に discardStudyReminderSetting で空にしてあるので触れない
   */
  runSerially(cancelScheduledStudyReminders).catch((error: unknown) => console.warn("Failed to cancel study reminders:", error))
  await cancelScheduledStudyReminders()
}

/**
 * store の学習のリマインダーの設定と権限を空にし、世代を進めてキューに残った処理の結果を反映させない。
 * この端末の予約と、通知のタップの遷移待ち（pendingHref）は残す
 */
export const discardStudyReminderSetting = (): void => {
  /**
   * 次のユーザーの取得に失敗したときに前のユーザーの値が出たり、その値で PUT したりしないよう、前のユーザーの処理の結果を反映しない
   */
  generation += 1
  pendingSave = null
  /**
   * 予約は取り消さない（ログインが切れても通知は届き、タップでログイン画面に進む仕様）。
   * 通知のタップの遷移待ち（pendingHref）は、ログイン後に開始確認を開くため残す
   */
  useStudyReminderStore.getState().clearSetting()
}
