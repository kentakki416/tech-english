import { Admin } from "@repo/domain"

/**
 * profile を省くと、name と avatarUrl は今の値のままにする
 */
export type RecordAdminSignInInput = {
  profile?: { avatarUrl: string | null; name: string }
  signedInAt: Date
}

export interface AdminRepository {
  /**
   * email が一致する admin（admins テーブル）を返す。登録されていなければ null
   */
  findByEmail(email: string): Promise<Admin | null>
  /**
   * ID の admin を返す。登録されていなければ null
   */
  findById(id: number): Promise<Admin | null>
  /**
   * admin のログインを記録する。last_signed_in_at を signedInAt にし、profile があれば name と avatar_url も上書きして、更新後の admin を返す。
   * admin が居なければ throw する
   */
  recordSignIn(id: number, data: RecordAdminSignInInput): Promise<Admin>
}
