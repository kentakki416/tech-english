/**
 * ユーザーのログイン方法 1 件（どの provider のどのアカウントでログインするか）
 */
export type AuthAccount = {
  createdAt: Date
  id: number
  /**
   * "google" | "github" | "dev"
   */
  provider: string
  providerAccountId: string
  updatedAt: Date
  userId: number
}
