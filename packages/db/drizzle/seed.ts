/* eslint-disable no-console */
import type { Plan } from "@repo/domain"

import { env } from "../migrate/env"
import { createDrizzleClient } from "../src/drizzle/client"
import { admins, authAccounts, userPlanChanges, users, userSubscriptions } from "../src/drizzle/schema"

const db = createDrizzleClient({ url: env.DATABASE_URL })

type DevUserSeed = {
  email: string
  name: string
  plan: Plan
}

/**
 * dev-login（`/api/auth/dev-login`）でログインできる開発用ユーザー。Free と Pro の両方を dev-login で試せるよう、プランを分ける
 */
const devUsers: DevUserSeed[] = [
  { email: "alice@dev.local", name: "Alice (dev)", plan: "free" },
  { email: "bob@dev.local", name: "Bob (dev)", plan: "pro" },
]

const SEED_PLAN_NOTE = "seed"

/**
 * 開発用ユーザーに、plan の購読の行と、free から変えた履歴を足す。free なら何もしない。
 * 行があれば何もしない（何度流しても行が増えない）。コマンドで Free に戻した（行を消した）後に流すと Pro に戻る
 */
const seedDevPlan = async (userId: number, plan: Plan) => {
  if (plan === "free") return
  await db.transaction(async (tx) => {
    const now = new Date()
    const [createdSubscription] = await tx
      .insert(userSubscriptions)
      .values({ note: SEED_PLAN_NOTE, plan, source: "manual", startsAt: now, userId })
      .onConflictDoNothing({ target: userSubscriptions.userId })
      .returning({ id: userSubscriptions.id })
    if (!createdSubscription) return
    await tx.insert(userPlanChanges).values({
      changedAt: now,
      fromPlan: "free",
      reason: SEED_PLAN_NOTE,
      source: "manual",
      toPlan: plan,
      userId,
    })
  })
}

/**
 * 開発用ユーザー（devUsers）を email で upsert し、dev-login 用の認証アカウント（provider が dev）とプランの購読の行を足す
 */
const seedDevUsers = async () => {
  for (const devUser of devUsers) {
    const [user] = await db
      .insert(users)
      .values({ email: devUser.email, name: devUser.name })
      .onConflictDoUpdate({
        set: { name: devUser.name, updatedAt: new Date() },
        target: users.email,
      })
      .returning()
    if (!user) throw new Error(`Failed to upsert dev user: ${devUser.email}`)

    /**
     * provider を "dev" にして、Google・GitHub のアカウントと衝突させずに dev ユーザーを識別する
     */
    await db
      .insert(authAccounts)
      .values({ provider: "dev", providerAccountId: devUser.email, userId: user.id })
      .onConflictDoNothing({ target: [authAccounts.provider, authAccounts.providerAccountId] })
    await seedDevPlan(user.id, devUser.plan)
    console.log(`Seeded dev user: ${devUser.email} (id=${user.id}, plan=${devUser.plan})`)
  }
}

/**
 * admin の dev ログインで使う開発用の admin
 */
const DEV_ADMIN_EMAIL = "admin@dev.local"

/**
 * 開発用の admin（DEV_ADMIN_EMAIL）を、無ければ admins に足す
 */
const seedDevAdmin = async () => {
  await db
    .insert(admins)
    .values({ email: DEV_ADMIN_EMAIL, name: "Admin (dev)" })
    .onConflictDoNothing({ target: admins.email })
  console.log(`Seeded dev admin: ${DEV_ADMIN_EMAIL}`)
}

/**
 * NODE_ENV が production なら何もせず、それ以外は開発用ユーザーと admin を投入する
 */
const seedDevData = async () => {
  if (env.NODE_ENV === "production") {
    console.log("Skip seeding: NODE_ENV=production")
    return
  }
  await seedDevUsers()
  await seedDevAdmin()
  console.log("Seed completed (PostgreSQL)")
}

seedDevData()
  .catch((error) => {
    console.error(error)
    process.exit(1)
  })
  .finally(async () => {
    await db.$disconnect()
  })
