import type { AdminUserSort, User } from "@repo/domain"

import type { ReadOptions } from "./read-options"
import type { TransactionContext } from "./transaction"

export type CreateUserInput = {
  avatarUrl?: string
  email?: string
  name?: string
  /**
   * 省略すると DB の既定値（Asia/Tokyo）
   */
  timezone?: string
}

export type UpdateUserProfileInput = {
  avatarUrl: string | null
  name: string
}

export type AdminUserListItem = User & {
  /**
   * 最後に問題を解いた・単語帳で答えた・文法を学んだ日（学習したときのユーザーのタイムゾーンの日付）。学習していなければ null
   */
  lastStudiedDate: string | null
  /**
   * ログイン方法（名前順・重複なし）
   */
  providers: string[]
  solvedAttempts: number
}

export type FindUsersForAdminQuery = {
  limit: number
  offset: number
  order: "asc" | "desc"
  /**
   * 名前・メールアドレスの部分一致
   */
  q?: string
  sort: AdminUserSort
}

export interface UserRepository {
  /**
   * ユーザーを作り、作ったユーザーを返す。tx を渡すとそのトランザクションで書く
   */
  create(data: CreateUserInput, tx?: TransactionContext): Promise<User>
  /**
   * users の行を物理削除する。関連テーブルは DB の ON DELETE CASCADE で消えるので個別に消さない。
   * 対象が無いときは何もしない（同時に 2 回削除されても 2 回目が失敗しないように）。tx を渡すとそのトランザクションで消す
   */
  deleteById(id: number, tx?: TransactionContext): Promise<void>
  /**
   * email が一致するユーザーを返す。居なければ null
   */
  findByEmail(email: string): Promise<User | null>
  /**
   * ID のユーザーを返す。居なければ null
   */
  findById(id: number, options?: ReadOptions): Promise<User | null>
  /**
   * admin のユーザー一覧の 1 ページ分を返す。ユーザーに解いた回数・最後に学習した日・ログイン方法を結び、q で絞り込み、
   * sort・order で並べ（値の無いユーザーは最後、同じなら id の順）、offset・limit で切り出す。total は絞り込んだ全体の件数
   */
  findForAdmin(query: FindUsersForAdminQuery): Promise<{ items: AdminUserListItem[]; total: number }>
  /**
   * tx が終わるまで、そのユーザーの users の行を FOR NO KEY UPDATE でロックする。ロックできたら true、行が無ければ false
   */
  lockUser(userId: number, tx: TransactionContext): Promise<boolean>
  /**
   * ユーザーの名前とアイコンの URL を上書きし、更新後のユーザーを返す。対象が無いときは throw する
   */
  updateProfile(id: number, data: UpdateUserProfileInput): Promise<User>
  /**
   * ユーザーのタイムゾーンを上書きし、更新後のユーザーを返す。対象が無いときは throw する
   */
  updateTimezone(id: number, timezone: string): Promise<User>
}
