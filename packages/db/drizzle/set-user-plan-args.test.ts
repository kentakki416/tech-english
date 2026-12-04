/**
 * drizzle/ は vitest の対象（test/）の外なので、Node 標準の node:test で書く
 */
import assert from "node:assert/strict"
import { describe, it } from "node:test"

import { parseSetUserPlanArgs } from "./set-user-plan-args"

const NOW = new Date("2026-12-10T03:00:00.000Z")

describe("parseSetUserPlanArgs", () => {
  describe("正常系", () => {
    it("--plan pro だけなら期限なし・メモなしで、email は小文字にそろえる", () => {
      assert.deepEqual(parseSetUserPlanArgs(["--email", "Alice@Dev.Local", "--plan", "pro"], NOW), {
        email: "alice@dev.local",
        endsAt: null,
        note: null,
        plan: "pro",
      })
    })

    it("--until の時差の付いた日時はその時刻に終わる。--note はそのまま", () => {
      assert.deepEqual(
        parseSetUserPlanArgs(["--email", "alice@dev.local", "--plan", "pro", "--until", "2027-01-31T23:59:59+09:00", "--note", "テスター"], NOW),
        { email: "alice@dev.local", endsAt: new Date("2027-01-31T14:59:59.000Z"), note: "テスター", plan: "pro" },
      )
    })

    it("--until は Z の付いた日時も受ける", () => {
      const result = parseSetUserPlanArgs(["--email", "alice@dev.local", "--plan", "pro", "--until", "2027-01-31T15:00:00Z"], NOW)

      assert.deepEqual(result?.endsAt, new Date("2027-01-31T15:00:00.000Z"))
    })

    it("--until は今より 1 ミリ秒後なら受ける", () => {
      const result = parseSetUserPlanArgs(["--email", "alice@dev.local", "--plan", "pro", "--until", "2026-12-10T03:00:00.001Z"], NOW)

      assert.deepEqual(result?.endsAt, new Date("2026-12-10T03:00:00.001Z"))
    })

    it("--plan free は期限なし", () => {
      assert.deepEqual(parseSetUserPlanArgs(["--email", "alice@dev.local", "--plan", "free"], NOW), {
        email: "alice@dev.local",
        endsAt: null,
        note: null,
        plan: "free",
      })
    })
  })

  describe("異常系", () => {
    const cases: [string, string[]][] = [
      ["--email が無い", ["--plan", "pro"]],
      ["--email の形が不正", ["--email", "alice", "--plan", "pro"]],
      ["--plan が無い", ["--email", "alice@dev.local"]],
      ["--plan が PLANS に無い", ["--email", "alice@dev.local", "--plan", "premium"]],
      ["--until が過去", ["--email", "alice@dev.local", "--plan", "pro", "--until", "2020-01-01T00:00:00+09:00"]],
      ["--until が今ちょうど", ["--email", "alice@dev.local", "--plan", "pro", "--until", "2026-12-10T03:00:00.000Z"]],
      ["--until が日時として読めない", ["--email", "alice@dev.local", "--plan", "pro", "--until", "someday"]],
      ["--until が日付だけ（UTC の 0 時に終わり、日本時間では 9 時に切れる）", ["--email", "alice@dev.local", "--plan", "pro", "--until", "2027-01-31"]],
      ["--until が時差の無い日時（動かしたマシンのタイムゾーンで読まれる）", ["--email", "alice@dev.local", "--plan", "pro", "--until", "2027-01-31T23:59"]],
      ["--until が存在しない日付", ["--email", "alice@dev.local", "--plan", "pro", "--until", "2027-02-30T00:00:00+09:00"]],
      ["--until の時差が範囲の外（+24:00）", ["--email", "alice@dev.local", "--plan", "pro", "--until", "2027-01-31T00:00:00+24:00"]],
      ["--plan free に --until を付けた", ["--email", "alice@dev.local", "--plan", "free", "--until", "2027-01-31T23:59:59+09:00"]],
      ["知らないオプション", ["--email", "alice@dev.local", "--plan", "pro", "--force"]],
      ["値の無いオプション", ["--email", "alice@dev.local", "--plan"]],
    ]

    for (const [title, args] of cases) {
      it(`${title}なら null`, () => {
        assert.equal(parseSetUserPlanArgs(args, NOW), null)
      })
    }
  })
})
