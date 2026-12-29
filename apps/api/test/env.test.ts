import { forTesting } from "../src/env"

const { apiEnvSchema } = forTesting

/**
 * DB・Redis の接続先と、すべて別の値の JWT の鍵 4 つの env。ほかの項目は既定値か任意なので、これだけで通る
 */
const VALID_ENV = {
  DATABASE_URL: "postgresql://postgres:password@localhost:5433/tech-english_test",
  JWT_ACCESS_SECRET: "access-secret-at-least-32-characters",
  JWT_ADMIN_ACCESS_SECRET: "admin-access-secret-at-least-32-characters",
  JWT_ADMIN_REFRESH_SECRET: "admin-refresh-secret-at-least-32-characters",
  JWT_REFRESH_SECRET: "refresh-secret-at-least-32-characters",
  REDIS_URL: "redis://localhost:6380/1",
}

/**
 * Stripe のテスト環境の env（値は形だけ）
 */
const VALID_STRIPE_ENV = {
  STRIPE_PRICE_ID_MONTHLY: "price_monthly",
  STRIPE_PRICE_ID_YEARLY: "price_yearly",
  STRIPE_SECRET_KEY: "sk_test_xxx",
  STRIPE_WEBHOOK_SECRET: "whsec_xxx",
}

describe("apiEnvSchema", () => {
  describe("正常系", () => {
    it("JWT の鍵 4 つがすべて別の値なら通る", () => {
      expect(apiEnvSchema.safeParse(VALID_ENV).success).toBe(true)
    })

    it.each(["2027-01-31T00:00:00+09:00", "2027-01-31T00:00:00.000Z"])("PLAN_PROMO_PRO_UNTIL は時差の付いた日時 %s を受ける", (value) => {
      expect(apiEnvSchema.safeParse({ ...VALID_ENV, PLAN_PROMO_PRO_UNTIL: value }).data?.PLAN_PROMO_PRO_UNTIL).toBe(value)
    })

    it("PLAN_PROMO_PRO_UNTIL の空文字は未設定と同じ", () => {
      const result = apiEnvSchema.safeParse({ ...VALID_ENV, PLAN_PROMO_PRO_UNTIL: "" })

      expect(result.success).toBe(true)
      expect(result.data?.PLAN_PROMO_PRO_UNTIL).toBeUndefined()
    })

    it("Stripe の env が 4 つとも無くても通る（決済の API だけが使えない）", () => {
      const result = apiEnvSchema.safeParse(VALID_ENV)

      expect(result.success).toBe(true)
      expect(result.data?.STRIPE_SECRET_KEY).toBeUndefined()
    })

    it("Stripe の env が 4 つともテスト環境の値なら通る", () => {
      expect(apiEnvSchema.safeParse({ ...VALID_ENV, ...VALID_STRIPE_ENV }).success).toBe(true)
    })

    it("Stripe の env の空文字は未設定と同じ", () => {
      const emptyStripeEnv = Object.fromEntries(Object.keys(VALID_STRIPE_ENV).map((key) => [key, ""]))

      expect(apiEnvSchema.safeParse({ ...VALID_ENV, ...emptyStripeEnv }).success).toBe(true)
    })

    it("production なら Stripe の本番の鍵を受ける", () => {
      const env = { ...VALID_ENV, ...VALID_STRIPE_ENV, NODE_ENV: "production", PLAN_PROMO_PRO_UNTIL: "2020-01-01T00:00:00+09:00", STRIPE_SECRET_KEY: "sk_live_xxx" }

      expect(apiEnvSchema.safeParse(env).success).toBe(true)
    })

    it("production でも PLAN_PROMO_PRO_UNTIL があれば通る（過去の日時も受ける）", () => {
      expect(apiEnvSchema.safeParse({ ...VALID_ENV, NODE_ENV: "production", PLAN_PROMO_PRO_UNTIL: "2020-01-01T00:00:00+09:00" }).success).toBe(true)
    })

    it.each([[undefined], [""]])("WEB_CLIENT_IP_SECRET が %j なら未設定として通る（利用者の IP の header を見ない）", (value) => {
      const result = apiEnvSchema.safeParse({ ...VALID_ENV, WEB_CLIENT_IP_SECRET: value })

      expect(result.success).toBe(true)
      expect(result.data?.WEB_CLIENT_IP_SECRET).toBeUndefined()
    })
  })

  describe("異常系", () => {
    it.each(["DATABASE_URL", "REDIS_URL"] as const)("%s が無ければ失敗する", (key) => {
      const result = apiEnvSchema.safeParse({ ...VALID_ENV, [key]: undefined })

      expect(result.success).toBe(false)
      expect(result.error?.issues[0].path).toEqual([key])
    })

    it("WEB_CLIENT_IP_SECRET が 32 文字未満なら失敗する（境界値）", () => {
      const result = apiEnvSchema.safeParse({ ...VALID_ENV, WEB_CLIENT_IP_SECRET: "a".repeat(31) })

      expect(result.success).toBe(false)
      expect(result.error?.issues[0].path).toEqual(["WEB_CLIENT_IP_SECRET"])
      expect(apiEnvSchema.safeParse({ ...VALID_ENV, WEB_CLIENT_IP_SECRET: "a".repeat(32) }).success).toBe(true)
    })

    it.each(["2027-01-31", "2027-01-31T00:00:00", "someday", "2027-01-31T00:00:00+24:00"])("PLAN_PROMO_PRO_UNTIL が読める時差の付いた日時でない %s なら失敗する", (value) => {
      const result = apiEnvSchema.safeParse({ ...VALID_ENV, PLAN_PROMO_PRO_UNTIL: value })

      expect(result.success).toBe(false)
      expect(result.error?.issues[0].path).toEqual(["PLAN_PROMO_PRO_UNTIL"])
    })

    it.each([[undefined], [""]])("production で PLAN_PROMO_PRO_UNTIL が %j なら失敗する", (value) => {
      const result = apiEnvSchema.safeParse({ ...VALID_ENV, NODE_ENV: "production", PLAN_PROMO_PRO_UNTIL: value })

      expect(result.success).toBe(false)
      expect(result.error?.issues).toHaveLength(1)
      expect(result.error?.issues[0].path).toEqual(["PLAN_PROMO_PRO_UNTIL"])
    })

    it.each(["STRIPE_PRICE_ID_MONTHLY", "STRIPE_PRICE_ID_YEARLY", "STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET"] as const)("Stripe の env のうち %s だけが無ければ失敗する", (key) => {
      const result = apiEnvSchema.safeParse({ ...VALID_ENV, ...VALID_STRIPE_ENV, [key]: undefined })

      expect(result.success).toBe(false)
      expect(result.error?.issues).toHaveLength(1)
      expect(result.error?.issues[0].path).toEqual([key])
    })

    it("production 以外で Stripe の本番の鍵なら失敗する", () => {
      const result = apiEnvSchema.safeParse({ ...VALID_ENV, ...VALID_STRIPE_ENV, STRIPE_SECRET_KEY: "sk_live_xxx" })

      expect(result.success).toBe(false)
      expect(result.error?.issues[0].path).toEqual(["STRIPE_SECRET_KEY"])
    })

    it.each([
      ["STRIPE_SECRET_KEY", "pk_test_xxx"],
      ["STRIPE_WEBHOOK_SECRET", "secret"],
      ["STRIPE_PRICE_ID_MONTHLY", "prod_xxx"],
    ] as const)("%s が Stripe の値の形でない（%s）なら失敗する", (key, value) => {
      const result = apiEnvSchema.safeParse({ ...VALID_ENV, ...VALID_STRIPE_ENV, [key]: value })

      expect(result.success).toBe(false)
      expect(result.error?.issues[0].path).toEqual([key])
    })

    it.each([
      ["JWT_ACCESS_SECRET", "JWT_REFRESH_SECRET"],
      ["JWT_ACCESS_SECRET", "JWT_ADMIN_ACCESS_SECRET"],
      ["JWT_ACCESS_SECRET", "JWT_ADMIN_REFRESH_SECRET"],
      ["JWT_REFRESH_SECRET", "JWT_ADMIN_ACCESS_SECRET"],
      ["JWT_REFRESH_SECRET", "JWT_ADMIN_REFRESH_SECRET"],
      ["JWT_ADMIN_ACCESS_SECRET", "JWT_ADMIN_REFRESH_SECRET"],
    ] as const)("%s と %s が同じ値なら失敗し、どちらかの鍵に custom の issue を 1 つだけ付ける", (first, second) => {
      const result = apiEnvSchema.safeParse({ ...VALID_ENV, [second]: VALID_ENV[first] })

      expect(result.success).toBe(false)
      expect(result.error?.issues).toHaveLength(1)
      expect(result.error?.issues[0].code).toBe("custom")
      expect([first, second]).toContain(result.error?.issues[0].path[0])
    })
  })
})
