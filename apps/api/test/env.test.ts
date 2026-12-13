import { forTesting } from "../src/env"

const { apiEnvSchema } = forTesting

/**
 * JWT の鍵 4 つがすべて別の値の env。ほかの項目は既定値か任意なので、これだけで通る
 */
const VALID_ENV = {
  JWT_ACCESS_SECRET: "access-secret-at-least-32-characters",
  JWT_ADMIN_ACCESS_SECRET: "admin-access-secret-at-least-32-characters",
  JWT_ADMIN_REFRESH_SECRET: "admin-refresh-secret-at-least-32-characters",
  JWT_REFRESH_SECRET: "refresh-secret-at-least-32-characters",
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

    it("production でも PLAN_PROMO_PRO_UNTIL があれば通る（過去の日時も受ける）", () => {
      expect(apiEnvSchema.safeParse({ ...VALID_ENV, NODE_ENV: "production", PLAN_PROMO_PRO_UNTIL: "2020-01-01T00:00:00+09:00" }).success).toBe(true)
    })
  })

  describe("異常系", () => {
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
