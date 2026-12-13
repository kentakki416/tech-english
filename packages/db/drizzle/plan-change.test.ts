/**
 * drizzle/ は vitest の対象（test/）の外なので、Node 標準の node:test で書く
 */
import assert from "node:assert/strict"
import { describe, it } from "node:test"

import type { UserSubscription } from "@repo/domain"

import { decideUserPlanChange } from "./plan-change"

const NOW = new Date("2026-12-10T03:00:00.000Z")
const ENDS_AT = new Date("2027-01-31T00:00:00.000Z")

/**
 * 2026-12-01 に始まった期限なしの Pro の購読を作り、overrides の項目で上書きする
 */
const buildSubscription = (overrides: Partial<UserSubscription> = {}): UserSubscription => ({
  id: 1,
  billingInterval: null,
  cancelAtPeriodEnd: false,
  endsAt: null,
  note: null,
  plan: "pro",
  source: "manual",
  startsAt: new Date("2026-12-01T00:00:00.000Z"),
  status: "active",
  stripeSubscriptionId: null,
  trialEndsAt: null,
  userId: 7,
  createdAt: new Date("2026-12-01T00:00:00.000Z"),
  updatedAt: new Date("2026-12-01T00:00:00.000Z"),
  ...overrides,
})

describe("decideUserPlanChange", () => {
  describe("正常系", () => {
    it("Free から Pro にすると、行を書いて free → pro の履歴を足す", () => {
      assert.deepEqual(decideUserPlanChange({ current: null, now: NOW, to: { endsAt: ENDS_AT, plan: "pro" } }), {
        history: { endsAt: ENDS_AT, fromPlan: "free", toPlan: "pro" },
        subscription: "upsert",
      })
    })

    it("同じ Pro でも期限を延ばすと、行を書いて pro → pro の履歴を足す", () => {
      const later = new Date("2027-03-31T00:00:00.000Z")

      assert.deepEqual(decideUserPlanChange({ current: buildSubscription({ endsAt: ENDS_AT }), now: NOW, to: { endsAt: later, plan: "pro" } }), {
        history: { endsAt: later, fromPlan: "pro", toPlan: "pro" },
        subscription: "upsert",
      })
    })

    it("Pro から Free にすると、行を消して pro → free の履歴を足す", () => {
      assert.deepEqual(decideUserPlanChange({ current: buildSubscription(), now: NOW, to: { endsAt: null, plan: "free" } }), {
        history: { endsAt: null, fromPlan: "pro", toPlan: "free" },
        subscription: "delete",
      })
    })

    it("期限の切れた行に Pro を付け直すと、free → pro として行を書く", () => {
      const current = buildSubscription({ endsAt: new Date("2026-12-05T00:00:00.000Z") })

      assert.deepEqual(decideUserPlanChange({ current, now: NOW, to: { endsAt: null, plan: "pro" } }), {
        history: { endsAt: null, fromPlan: "free", toPlan: "pro" },
        subscription: "upsert",
      })
    })
  })

  describe("異常系", () => {
    it("Pro のプランも期限も同じなら、何もしない", () => {
      assert.deepEqual(decideUserPlanChange({ current: buildSubscription({ endsAt: ENDS_AT }), now: NOW, to: { endsAt: new Date(ENDS_AT), plan: "pro" } }), {
        history: null,
        subscription: "keep",
      })
    })

    it("行の無いユーザーを Free にしても、何もしない", () => {
      assert.deepEqual(decideUserPlanChange({ current: null, now: NOW, to: { endsAt: null, plan: "free" } }), {
        history: null,
        subscription: "keep",
      })
    })

    it("期限の切れた行を Free にすると、行は消すが履歴は足さない（今のプランは Free のまま）", () => {
      const current = buildSubscription({ endsAt: new Date("2026-12-05T00:00:00.000Z") })

      assert.deepEqual(decideUserPlanChange({ current, now: NOW, to: { endsAt: null, plan: "free" } }), {
        history: null,
        subscription: "delete",
      })
    })

    it("まだ始まっていない Pro の行を Free にすると、行は消す（残すと始まる時刻に Pro になる）が履歴は足さない", () => {
      const current = buildSubscription({ startsAt: new Date("2026-12-20T00:00:00.000Z") })

      assert.deepEqual(decideUserPlanChange({ current, now: NOW, to: { endsAt: null, plan: "free" } }), {
        history: null,
        subscription: "delete",
      })
    })
  })
})
