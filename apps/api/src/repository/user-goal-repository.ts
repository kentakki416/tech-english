import type { UserGoal } from "@repo/domain"

import type { TransactionReadOptions } from "./read-options"

/**
 * すべての項目を上書きする（空は null）。予定の曜日は月曜からの順で重複しないもの（DB は重複を止めない）
 */
export type UpsertUserGoalInput = Pick<UserGoal, "goalText" | "studySchedule" | "targetDate">

/**
 * ユーザーの目標（user_goals。1 ユーザー 1 行）のリポジトリ
 */
export interface UserGoalRepository {
  /**
   * そのユーザーの目標を返す。未設定なら null
   */
  findByUserId(userId: number, options?: TransactionReadOptions): Promise<UserGoal | null>
  /**
   * user_id の行があれば全項目を上書き、無ければ作る。予定を最後に変えた日時は、行を作るときと予定が変わったときだけ今にする。
   * 存在しない userId は外部キー違反で throw する
   */
  upsertByUserId(userId: number, data: UpsertUserGoalInput): Promise<UserGoal>
}
