import { DrizzleClient, eq, type SQL, sql, users } from "@repo/db"
import type { AdminUserSort, User } from "@repo/domain"

import type { ReadOptions } from "../read-options"
import type { TransactionContext } from "../transaction"
import type {
  AdminUserListItem,
  CreateUserInput,
  FindUsersForAdminQuery,
  UpdateUserProfileInput,
  UserRepository,
} from "../user-repository"

import { buildContainsLikePattern } from "./like-pattern"
import { resolveDrizzleClient } from "./transaction-runner"
import { convertUtcTimestampTextToDate } from "./utc-timestamp"

type UserRow = typeof users.$inferSelect

type AdminUserListRow = {
  id: number
  avatar_url: string | null
  created_at: string
  email: string | null
  last_studied_date: string | null
  name: string | null
  providers: string[]
  solved_attempts: string
  timezone: string
  total: string
  updated_at: string
}

/**
 * admin のユーザー一覧の並べ替えの式（u は users、a は提出の集計、v は単語帳の答えの集計、g は文法の活動の集計）。出力の別名ではなく式で書く
 * （別名は入力の列と同じ名前があり、式で包むと入力の列に解決が変わって並びが黙って変わるため）
 */
const ADMIN_USER_SORT_EXPRESSIONS: Record<AdminUserSort, SQL> = {
  created_at: sql`u.created_at`,
  last_studied_date: sql`GREATEST(a.last_date, v.last_date, g.last_date)`,
  solved_attempts: sql`coalesce(a.solved_attempts, 0)`,
}

export class DrizzleUserRepository implements UserRepository {
  private _db: DrizzleClient

  constructor(db: DrizzleClient) {
    this._db = db
  }

  public async findById(id: number, options?: ReadOptions): Promise<User | null> {
    const reader = options?.fromPrimary ? this._db.$primary : this._db
    const [row] = await reader.select().from(users).where(eq(users.id, id))
    if (!row) return null
    return this._convertUserRowToDomain(row)
  }

  public async findForAdmin(query: FindUsersForAdminQuery): Promise<{ items: AdminUserListItem[]; total: number }> {
    const searchCondition = query.q === undefined
      ? sql`TRUE`
      : sql`(u.name ILIKE ${buildContainsLikePattern(query.q)} ESCAPE '\\' OR u.email ILIKE ${buildContainsLikePattern(query.q)} ESCAPE '\\')`
    /**
     * users に、提出の数と最後の study_date・単語帳の最後の study_date・文法の最後の study_date・ログイン方法を、それぞれユーザーごとに束ねて left join する
     */
    const userListSelect = sql`
      SELECT u.id, u.avatar_url, u.email, u.name, u.timezone,
             u.created_at::text AS created_at, u.updated_at::text AS updated_at,
             coalesce(a.solved_attempts, 0) AS solved_attempts,
             GREATEST(a.last_date, v.last_date, g.last_date)::text AS last_studied_date,
             coalesce(p.providers, '{}') AS providers,
             count(*) OVER () AS total
        FROM users u
        LEFT JOIN (
          SELECT user_id, count(*) AS solved_attempts, max(study_date) AS last_date
            FROM reading_attempts WHERE status = 'submitted' GROUP BY user_id
        ) a ON a.user_id = u.id
        LEFT JOIN (SELECT user_id, max(study_date) AS last_date FROM vocabulary_reviews GROUP BY user_id) v ON v.user_id = u.id
        LEFT JOIN (SELECT user_id, max(study_date) AS last_date FROM grammar_activities GROUP BY user_id) g ON g.user_id = u.id
        LEFT JOIN (
          SELECT user_id, array_agg(DISTINCT provider ORDER BY provider) AS providers FROM auth_accounts GROUP BY user_id
        ) p ON p.user_id = u.id
       WHERE ${searchCondition}
    `
    const direction = query.order === "asc" ? sql`ASC` : sql`DESC`
    const userListResult = await this._db.execute<AdminUserListRow>(sql`
      ${userListSelect}
       ORDER BY ${ADMIN_USER_SORT_EXPRESSIONS[query.sort]} ${direction} NULLS LAST, u.id
       LIMIT ${query.limit} OFFSET ${query.offset}
    `)
    if (userListResult.rows.length > 0) {
      return { items: userListResult.rows.map((row) => this._convertAdminUserListRowToItem(row)), total: Number(userListResult.rows[0].total) }
    }
    if (query.offset === 0) return { items: [], total: 0 }
    /**
     * 範囲外のページ（offset が 1 以上で行が 0 件）では count(*) OVER () が取れないので、件数だけ数え直す。
     * 結ぶ集計はどれもユーザーに 1 対 1 なので、件数は users だけで数えられる
     */
    const userCountResult = await this._db.execute<{ total: string }>(sql`SELECT count(*) AS total FROM users u WHERE ${searchCondition}`)
    return { items: [], total: Number(userCountResult.rows[0]?.total ?? 0) }
  }

  public async lockUser(userId: number, tx: TransactionContext): Promise<boolean> {
    const rows = await resolveDrizzleClient(this._db, tx)
      .select({ id: users.id })
      .from(users)
      .where(eq(users.id, userId))
      /**
       * FOR NO KEY UPDATE にするのは、同じユーザーのほかのテーブルへの insert（外部キーの確認が取る FOR KEY SHARE）を待たせないため。
       * FOR NO KEY UPDATE 同士はぶつかるので、同じ行を取るトランザクションどうしが直列になる
       */
      .for("no key update")
    return rows.length > 0
  }

  public async findByEmail(email: string): Promise<User | null> {
    const [row] = await this._db.select().from(users).where(eq(users.email, email))
    if (!row) return null
    return this._convertUserRowToDomain(row)
  }

  public async create(data: CreateUserInput, tx?: TransactionContext): Promise<User> {
    const client = resolveDrizzleClient(this._db, tx)
    const [row] = await client
      .insert(users)
      .values({
        avatarUrl: data.avatarUrl,
        email: data.email,
        name: data.name,
        timezone: data.timezone,
      })
      .returning()
    return this._convertUserRowToDomain(row)
  }

  public async updateProfile(id: number, data: UpdateUserProfileInput): Promise<User> {
    const [row] = await this._db
      .update(users)
      .set({
        avatarUrl: data.avatarUrl,
        name: data.name,
      })
      .where(eq(users.id, id))
      .returning()
    if (!row) throw new Error(`User not found: id=${id}`)
    return this._convertUserRowToDomain(row)
  }

  public async updateTimezone(id: number, timezone: string): Promise<User> {
    const [row] = await this._db
      .update(users)
      .set({ timezone })
      .where(eq(users.id, id))
      .returning()
    if (!row) throw new Error(`User not found: id=${id}`)
    return this._convertUserRowToDomain(row)
  }

  public async deleteById(id: number, tx?: TransactionContext): Promise<void> {
    await resolveDrizzleClient(this._db, tx).delete(users).where(eq(users.id, id))
  }

  /**
   * admin のユーザー一覧のクエリの行（列名は snake_case、日時は ::text）を AdminUserListItem の形にする
   */
  private _convertAdminUserListRowToItem(row: AdminUserListRow): AdminUserListItem {
    return {
      avatarUrl: row.avatar_url,
      createdAt: convertUtcTimestampTextToDate(row.created_at),
      email: row.email,
      id: row.id,
      lastStudiedDate: row.last_studied_date,
      name: row.name,
      providers: row.providers,
      solvedAttempts: Number(row.solved_attempts),
      timezone: row.timezone,
      updatedAt: convertUtcTimestampTextToDate(row.updated_at),
    }
  }

  /**
   * users テーブルの行を domain の User の形に写す
   */
  private _convertUserRowToDomain(row: UserRow): User {
    return {
      avatarUrl: row.avatarUrl,
      createdAt: row.createdAt,
      email: row.email,
      id: row.id,
      name: row.name,
      timezone: row.timezone,
      updatedAt: row.updatedAt,
    }
  }
}
