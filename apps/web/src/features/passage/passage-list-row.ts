import type { PassageListItemResponse } from "@repo/api-schema"

/**
 * Client Component の一覧からも使うので `server-only` を付けない
 */

export type PassageListStatus =
  | { bestCorrectCount: number, kind: "attempted" }
  | { kind: "in_progress" }
  | { kind: "unattempted" }

/**
 * 一覧の行に出す自分の状態を決める。期限内の挑戦中があれば、前に提出していても挑戦中にする（開くと続きから解ける）
 */
export const resolvePassageListStatus = (myStatus: PassageListItemResponse["my_status"]): PassageListStatus => {
  if (myStatus.in_progress_attempt_id !== null) return { kind: "in_progress" }
  if (myStatus.attempt_count === 0) return { kind: "unattempted" }
  return { bestCorrectCount: myStatus.best_correct_count ?? 0, kind: "attempted" }
}

/**
 * 制限時間（秒）を、一覧の目安の時間「約 7 分」にする。分の端数は切り上げる
 */
export const formatPassageEstimatedMinutes = (timeLimitSeconds: number): string => `約 ${Math.ceil(timeLimitSeconds / 60)} 分`
