import type { User } from "@repo/domain"

/**
 * admin のユーザーの一覧・詳細に載せるユーザー（ログインに使った provider と最後に学習した日を含む）を API のレスポンスの形にする
 */
export const convertAdminUserToResponse = (user: User & { lastStudiedDate: string | null, providers: string[] }) => ({
  id: user.id,
  avatar_url: user.avatarUrl,
  email: user.email,
  last_studied_date: user.lastStudiedDate,
  name: user.name,
  providers: user.providers,
  created_at: user.createdAt.toISOString(),
})
