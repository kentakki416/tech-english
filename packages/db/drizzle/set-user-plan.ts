/* eslint-disable no-console */
/**
 * ユーザーのプランを切り替え、user_plan_changes に履歴を 1 行足す（1 つのトランザクション）。
 * --plan pro は行を上書き（無ければ作る）、--plan free は行を消す。もともと行が無ければ（Free）何もせず、履歴も足さない
 *
 * 成功しても失敗しても、出力に email を出さない
 */
import { eq, sql } from "drizzle-orm"

import { type Plan, resolvePlan } from "@repo/domain"

import { createDrizzleClient } from "../src/drizzle/client"
import { userPlanChanges, users, userSubscriptions } from "../src/drizzle/schema"

import { formatCommandFailure } from "./command-failure"
import { parseSetUserPlanArgs } from "./set-user-plan-args"

const USAGE = "Usage: user:set-plan --email <email> --plan <free|pro> [--until <YYYY-MM-DD | datetime with offset>] [--note <text>]"

type SetUserPlanOutcome =
  | { fromPlan: Plan, status: "changed", toPlan: Plan, userId: number }
  | { status: "unchanged", userId: number }
  | { status: "user_not_found" }
  | { status: "users_ambiguous" }

const main = async () => {
  const now = new Date()
  const args = parseSetUserPlanArgs(process.argv.slice(2), now)
  if (!args) {
    console.error(USAGE)
    process.exit(1)
  }

  const db = createDrizzleClient()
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
      /**
       * from_plan には行で決まるプランを残す（全員 Pro の期間は api の env にしかないので含めない）
       */
      const fromPlan = resolvePlan({ now, promoProUntil: null, subscription: current ?? null }).plan

      if (args.plan === "free") {
        if (!current) return { status: "unchanged", userId: user.id }
        await tx.delete(userSubscriptions).where(eq(userSubscriptions.userId, user.id))
      } else {
        const subscription = { endsAt: args.endsAt, note: args.note, plan: args.plan, source: "manual" as const, startsAt: now }
        await tx
          .insert(userSubscriptions)
          .values({ ...subscription, userId: user.id })
          .onConflictDoUpdate({ set: { ...subscription, updatedAt: now }, target: userSubscriptions.userId })
      }

      await tx.insert(userPlanChanges).values({
        changedAt: now,
        fromPlan,
        reason: args.note,
        source: "manual",
        toPlan: args.plan,
        userId: user.id,
      })
      return { fromPlan, status: "changed", toPlan: args.plan, userId: user.id }
    })

    if (outcome.status === "user_not_found" || outcome.status === "users_ambiguous") {
      console.error(outcome.status === "user_not_found" ? "User not found" : "Multiple users match the email")
      process.exitCode = 1
      return
    }
    console.log(outcome.status === "changed"
      ? `Changed plan (userId=${outcome.userId}, ${outcome.fromPlan} -> ${outcome.toPlan})`
      : `Plan unchanged (userId=${outcome.userId})`)
  } finally {
    await db.$disconnect()
  }
}

main().catch((e: unknown) => {
  console.error(formatCommandFailure("Failed to set plan", e))
  process.exit(1)
})
