import { and, asc, authAccounts, DrizzleClient, eq, users } from "@repo/db"
import { AuthAccount, User } from "@repo/domain"

import type { AuthAccountRepository, AuthAccountWithUser, CreateAuthAccountInput } from "../auth-account-repository"
import type { TransactionContext } from "../transaction"

import { resolveDrizzleClient } from "./transaction-runner"

type AuthAccountRow = typeof authAccounts.$inferSelect
type UserRow = typeof users.$inferSelect

export class DrizzleAuthAccountRepository implements AuthAccountRepository {
  private _db: DrizzleClient

  constructor(db: DrizzleClient) {
    this._db = db
  }

  public async findByProvider(
    provider: string,
    providerAccountId: string
  ): Promise<AuthAccountWithUser | null> {
    const [row] = await this._db
      .select({
        authAccount: authAccounts,
        user: users,
      })
      .from(authAccounts)
      .innerJoin(users, eq(authAccounts.userId, users.id))
      .where(
        and(
          eq(authAccounts.provider, provider),
          eq(authAccounts.providerAccountId, providerAccountId),
        ),
      )

    if (!row) return null

    return {
      ...this._convertAuthAccountRowToDomain(row.authAccount),
      user: this._convertUserRowToDomain(row.user),
    }
  }

  public async findProvidersByUserId(userId: number): Promise<string[]> {
    const rows = await this._db
      .selectDistinct({ provider: authAccounts.provider })
      .from(authAccounts)
      .where(eq(authAccounts.userId, userId))
      .orderBy(asc(authAccounts.provider))
    return rows.map((row) => row.provider)
  }

  public async create(data: CreateAuthAccountInput, tx?: TransactionContext): Promise<AuthAccount> {
    const client = resolveDrizzleClient(this._db, tx)
    const [row] = await client
      .insert(authAccounts)
      .values({
        provider: data.provider,
        providerAccountId: data.providerAccountId,
        userId: data.userId,
      })
      .returning()

    return this._convertAuthAccountRowToDomain(row)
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

  /**
   * auth_accounts テーブルの行を domain の AuthAccount の形に写す
   */
  private _convertAuthAccountRowToDomain(row: AuthAccountRow): AuthAccount {
    return {
      createdAt: row.createdAt,
      id: row.id,
      provider: row.provider,
      providerAccountId: row.providerAccountId,
      updatedAt: row.updatedAt,
      userId: row.userId,
    }
  }
}
