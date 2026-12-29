/* eslint-disable no-console */
/**
 * ユーザーのプランか期限を切り替え、user_plan_changes に履歴を 1 行足す（1 つのトランザクション）。何をするかは decideUserPlanChange が決める
 *
 * 成功しても失敗しても、出力に email を出さない
 */
import { eq, sql } from "drizzle-orm"

import type { Plan, ResolvedPlan } from "@repo/domain"

import { env } from "../migrate/env"
import { createDrizzleClient } from "../src/drizzle/client"
import { userPlanChanges, users, userSubscriptions } from "../src/drizzle/schema"

import { formatCommandFailure } from "./command-failure"
import { decideUserPlanChange } from "./plan-change"
import { parseSetUserPlanArgs } from "./set-user-plan-args"

const USAGE = "Usage: user:set-plan --email <email> --plan <free|pro> [--until <datetime with offset, e.g. 2027-01-31T23:59:59+09:00>] [--note <text>]"

type SetUserPlanOutcome =
  | { fromPlan: Plan, status: "changed", to: ResolvedPlan, userId: number }
  | { hasRemovedInactiveRow: boolean, status: "unchanged", userId: number }
  | { status: "user_not_found" }
  | { status: "users_ambiguous" }

/**
 * プランと期限を出力の文にする（期限が無ければプランだけ、あれば `pro until {ISO 8601}`）
 */
const formatPlanPeriod = (plan: ResolvedPlan): string =>
  plan.endsAt === null ? plan.plan : `${plan.plan} until ${plan.endsAt.toISOString()}`

/**
 * 引数のユーザーのプランを切り替え、結果を出力する。引数が不正・ユーザーが見つからない・email が 2 人に合うときは終了コード 1 で終わる
 */
const setUserPlan = async () => {
  const now = new Date()
  const args = parseSetUserPlanArgs(process.argv.slice(2), now)
  if (!args) {
    console.error(USAGE)
    process.exit(1)
  }

  const db = createDrizzleClient({ url: env.DATABASE_URL })
  try {
    const outcome = await db.transaction(async (tx): Promise<SetUserPlanOutcome> => {
      /**
       * users.email は Google・GitHub が返した値のまま（大文字を含みうる）なので、小文字にそろえて比べる。
       * 大文字小文字だけが違うユーザーが 2 人いれば、どちらか決められないので止める。
       * users の行をロックするのは、行の無いユーザーに同時に流したとき、後の方が前の方の書いた行を読んでから from_plan を決めるため
       * （user_subscriptions の FOR UPDATE は、まだ無い行をロックできない）
       */
      const matchedUsers = await tx
        .select({ id: users.id })
        .from(users)
        .where(sql`lower(${users.email}) = ${args.email}`)
        .for("update")
      if (matchedUsers.length > 1) return { status: "users_ambiguous" }
      const [user] = matchedUsers
      if (!user) return { status: "user_not_found" }

      const [current] = await tx.select().from(userSubscriptions).where(eq(userSubscriptions.userId, user.id)).for("update")
      const to: ResolvedPlan = { endsAt: args.endsAt, plan: args.plan }
      const decision = decideUserPlanChange({ current: current ?? null, now, to })

      if (decision.subscription === "delete") {
        await tx.delete(userSubscriptions).where(eq(userSubscriptions.userId, user.id))
      } else if (decision.subscription === "upsert") {
        /**
         * Stripe の購読の行を手の Pro で上書きするときは、Stripe の状態を残さない（残すと、終わった購読の状態で Free になる）
         */
        const subscription = {
          billingInterval: null,
          cancelAtPeriodEnd: false,
          endsAt: to.endsAt,
          note: args.note,
          plan: to.plan,
          source: "manual" as const,
          startsAt: now,
          status: "active" as const,
          stripeSubscriptionId: null,
          trialEndsAt: null,
        }
        await tx
          .insert(userSubscriptions)
          .values({ ...subscription, userId: user.id })
          .onConflictDoUpdate({ set: { ...subscription, updatedAt: now }, target: userSubscriptions.userId })
      }

      if (decision.history === null) {
        return { hasRemovedInactiveRow: decision.subscription === "delete", status: "unchanged", userId: user.id }
      }
      await tx.insert(userPlanChanges).values({
        changedAt: now,
        ...decision.history,
        reason: args.note,
        source: "manual",
        userId: user.id,
      })
      return { fromPlan: decision.history.fromPlan, status: "changed", to, userId: user.id }
    })

    if (outcome.status === "user_not_found" || outcome.status === "users_ambiguous") {
      console.error(outcome.status === "user_not_found" ? "User not found" : "Multiple users match the email")
      process.exitCode = 1
      return
    }
    if (outcome.status === "changed") {
      console.log(`Changed plan (userId=${outcome.userId}, ${outcome.fromPlan} -> ${formatPlanPeriod(outcome.to)})`)
      return
    }
    console.log(outcome.hasRemovedInactiveRow
      ? `Plan unchanged; removed an inactive subscription row (userId=${outcome.userId})`
      : `Plan unchanged (userId=${outcome.userId})`)
  } finally {
    await db.$disconnect()
  }
}

setUserPlan().catch((error: unknown) => {
  console.error(formatCommandFailure("Failed to set plan", error))
  process.exit(1)
})
