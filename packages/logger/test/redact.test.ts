import { redactMetadata, redactSensitiveText } from "../src/redact"

const JWT = "eyJhbGciOiJIUzI1NiJ9.eyJ1c2VySWQiOjF9.c2lnbmF0dXJl_-x"

/**
 * 使う CPU の時間を比べる 2 つの文字列の、短いほうの長さ。短すぎると、長さの 2 乗で増える実装でも長さに比例する部分が効いて比が 16 倍から下がり、
 * MAX_CPU_TIME_RATIO を超えにくくなる
 */
const SHORT_TEXT_LENGTH = 15_000

const LONG_TEXT_LENGTH = SHORT_TEXT_LENGTH * 4

/**
 * 長さを 4 倍にしたときの、使う CPU の時間の比の上限。長さに比例すれば約 4 倍、長さの 2 乗なら約 16 倍になるので、間の 8 倍で分ける
 */
const MAX_CPU_TIME_RATIO = 8

/**
 * 1 回だけ計ると GC などが入って延びることがあるので、何回か計って最も短い時間を使う
 */
const MEASURE_ROUNDS = 3

/**
 * CI で CPU を取り合うと、6 万文字の文字列 1 回で経過時間が 1 秒近くになる。1 つのテストで 4 回分ほど流すので、既定の 5 秒では足りないことがある
 */
const CPU_TIME_RATIO_TEST_TIMEOUT_MS = 20_000

/**
 * redactSensitiveText に text を渡して返るまでに、このプロセスが使った CPU の時間（ミリ秒）を返す
 */
const measureRedactCpuMilliseconds = (text: string): number => {
  /**
   * 経過時間（performance.now）は、CI で CPU を取り合うと CPU を待つ時間が入って何倍にも延びる。CPU の時間は待つ時間を含まない
   */
  const cpuUsageBefore = process.cpuUsage()
  redactSensitiveText(text)
  const cpuUsage = process.cpuUsage(cpuUsageBefore)
  return (cpuUsage.user + cpuUsage.system) / 1000
}

describe("redactSensitiveText", () => {
  describe("正常系", () => {
    describe("伏せる", () => {
      it("文の中の email だけを伏せる", () => {
        expect(redactSensitiveText("login failed for taro@example.com today")).toBe("login failed for [REDACTED] today")
      })

      it("JWT を伏せる", () => {
        expect(redactSensitiveText(`token=${JWT}`)).toBe("token=[REDACTED]")
      })

      it.each([`token%3D${JWT}`, `Bearer%20${JWT}`, `%22${JWT}%22`])("URL エンコードした文字列の中の JWT を伏せる（%s）", (text) => {
        expect(redactSensitiveText(text)).not.toContain("eyJ")
      })

      it("Bearer の後のトークンを伏せ、Bearer は残す", () => {
        expect(redactSensitiveText("Authorization: Bearer abc.def")).toBe("Authorization: Bearer [REDACTED]")
      })

      it.each(["4242 4242 4242 4242", "4242-4242-4242-4242", "4242424242424242", "378282246310005", "3782 822463 10005", "3056 930902 5904"])(
        "カード番号 %s を伏せる",
        (cardNumber) => {
          expect(redactSensitiveText(`card: ${cardNumber}.`)).toBe("card: [REDACTED].")
        },
      )

      it.each([
        ["後に空白を挟んで CVV が続く", "4242424242424242 123", "[REDACTED] 123"],
        ["ハイフン区切りの後に空白を挟んで CVV が続く", "4242-4242-4242-4242 123", "[REDACTED] 123"],
        ["後に空白を挟んで有効期限が続く", "4242 4242 4242 4242 12/28", "[REDACTED] 12/28"],
        ["前に空白を挟んで数字がある", "123 4242424242424242", "123 [REDACTED]"],
        ["区切りを挟んで 20 桁以上続く", "4242 4242 4242 4242 4242", "[REDACTED] 4242"],
      ])("カード番号の%s並び（%s）は、カード番号の部分だけを伏せる", (_label, text, expected) => {
        expect(redactSensitiveText(text)).toBe(expected)
      })

      it("drizzle のエラーの message の params に入った email を伏せる", () => {
        const message = "Failed query: select \"id\" from \"users\" where \"email\" = $1\nparams: taro@example.com"

        expect(redactSensitiveText(message)).toBe(
          "Failed query: select \"id\" from \"users\" where \"email\" = $1\nparams: [REDACTED]",
        )
      })
    })

    describe("伏せない", () => {
      it.each([
        ["UUID", "550e8400-e29b-41d4-a716-446655440000"],
        ["trace ID", "4bf92f3577b34da6a3ce929d0e0e4736"],
        ["13 桁の時刻", "1767000000000"],
        ["Luhn の検査に通る 13 桁の時刻", "1767000000003"],
        ["ミリ秒まで持つ ISO 8601 の時刻", "2026-12-30T09:15:42.123Z"],
        ["10 桁の数字", "1234567890"],
        ["Luhn の検査に通らない 16 桁の数字", "4242424242424241"],
        ["一部が Luhn の検査に通る 20 桁の数字", "42424242424242424242"],
        ["数字の並びがカード番号の形になる UUID", "10c2c229-7060-4288-9872-40cb4877d18a"],
        ["先頭 3 つのグループが数字だけで、つなぐとカード番号になる UUID", "42424242-4242-4242-a716-446655440000"],
        ["英字に続く 16 桁の数字", "card4242424242424242"],
        ["email の形でない @", "@repo/logger"],
        ["stack の pnpm のパス", "at node_modules/.pnpm/drizzle-orm@1.0.0-rc.4_@electric-sql+pglite@0.3.2/node_modules/drizzle-orm/errors.cjs:15"],
      ])("%s（%s）は変えない", (_label, text) => {
        expect(redactSensitiveText(text)).toBe(text)
      })

      it.each([
        ["api の path", "/api/grammar-progress/sections/present-perfect-01/answers"],
        ["Stripe の申し込みの ID を含む api の path", "/api/billing/checkout-session/cs_live_a1B2c3D4e5F6g7H8i9J0kLmNoPqRsTuVwXyZ0123456789"],
        ["ブラウザの userAgent", "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"],
        ["iOS のアプリの userAgent", "mobile/1 CFNetwork/1568.200.51 Darwin/24.1.0"],
        ["Android のアプリの userAgent", "okhttp/4.12.0"],
        ["URL から追加した URL", "https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/404"],
        ["@ の後に著者の名前が続く URL", "https://medium.com/@author/understanding-the-event-loop-1a2b3c4d5e6f"],
        ["GitHub のファイルのパス", "docs/01-app/03-api-reference/04-functions/generate-metadata.mdx"],
        ["数字で始まるコミットの SHA", "4242424242424242a1b2c3d4e5f60718293a4b5c"],
        ["Google のアカウントの ID（21 桁）", "109876543210987654321"],
        ["Stripe のイベントの ID", "evt_1NG8Du2eZvKYlo2CUI79vXWy"],
      ])("ログに出る%s（%s）は変えない", (_label, text) => {
        expect(redactSensitiveText(text)).toBe(text)
      })

      it.each([
        ["空白で区切った 1 から 20", "1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20"],
        ["空白で区切った 2 の累乗", "1 2 4 8 16 32 64 128 256 512 1024 2048 4096"],
        ["空白で区切ったフィボナッチ数", "0 1 1 2 3 5 8 13 21 34 55 89 144 233 377 610 987 1597 2584 4181 6765 10946"],
        ["空白で区切ったポート番号", "Ports 80 443 8080 8443 3000 5432 6379 are open."],
        ["空白で区切った HTTP のステータスコード", "codes 200 201 204 301 302 304 400 401 403 404 409 422 429 500 502 503 504"],
        ["日付", "Node.js 22 was released on 2024-04-24."],
      ])("英文の中の%s（%s）は変えない", (_label, text) => {
        expect(redactSensitiveText(text)).toBe(text)
      })
    })
  })

  describe("異常系", () => {
    /**
     * 入力ごとに、長さの 2 乗で遅くなりうる処理のどれに当たるかが違う。`@` の前の英数字は EMAIL_PATTERN、`eyJ` の並びは JWT_PATTERN と
     * EMAIL_PATTERN、ハイフンを挟む数字はカード番号を探す処理（redactCardNumbersInDigitRun）と EMAIL_PATTERN に当たる。空白を挟む数字は、
     * 空白が EMAIL_PATTERN の文字でないのでカード番号を探す処理にだけ当たり、そこが遅くなったときの比が EMAIL_PATTERN の分で薄まらない
     */
    it.each([
      ["@ の前に英数字が長く続く", (length: number) => `${"a".repeat(length)}@`],
      ["eyJ が長く続く", (length: number) => "eyJ".repeat(length / 3)],
      ["1 桁の数字が空白を挟んで長く続く", (length: number) => "4 ".repeat(length / 2)],
      ["1 桁の数字がハイフンを挟んで長く続く", (length: number) => "1-".repeat(length / 2)],
    ])(`%s文字列は、長さを ${LONG_TEXT_LENGTH / SHORT_TEXT_LENGTH} 倍の ${LONG_TEXT_LENGTH} 文字にしても、使う CPU の時間が ${MAX_CPU_TIME_RATIO} 倍未満（長さの 2 乗では増えない）`, (_label, buildText) => {
      const shortText = buildText(SHORT_TEXT_LENGTH)
      const longText = buildText(LONG_TEXT_LENGTH)
      /**
       * 1 回目は正規表現のコンパイルなどが入って延びるので、計る前に 1 回流す
       */
      redactSensitiveText(shortText)
      const shortTextCpuMilliseconds: number[] = []
      const longTextCpuMilliseconds: number[] = []
      /**
       * 短い文字列と長い文字列を交互に計り、途中で CPU の速さが変わっても両方に同じように効くようにする
       */
      for (let round = 0; round < MEASURE_ROUNDS; round += 1) {
        shortTextCpuMilliseconds.push(measureRedactCpuMilliseconds(shortText))
        longTextCpuMilliseconds.push(measureRedactCpuMilliseconds(longText))
      }

      expect(Math.min(...longTextCpuMilliseconds) / Math.min(...shortTextCpuMilliseconds)).toBeLessThan(MAX_CPU_TIME_RATIO)
    }, CPU_TIME_RATIO_TEST_TIMEOUT_MS)
  })
})

describe("redactMetadata", () => {
  describe("正常系", () => {
    it("入れ子のオブジェクトと配列の中の文字列の email を伏せる", () => {
      const metadata = { emails: ["hanako@example.com"], user: { id: 1, contact: "taro@example.com" } }

      expect(redactMetadata(metadata)).toEqual({ emails: ["[REDACTED]"], user: { id: 1, contact: "[REDACTED]" } })
    })

    it("オブジェクトのキーの中の email も伏せる", () => {
      expect(redactMetadata({ failedByEmail: { "taro@example.com": 1 } })).toEqual({ failedByEmail: { "[REDACTED]": 1 } })
    })

    it("機密キーの値は、値の形によらず伏せる", () => {
      expect(redactMetadata({ password: "plain-password", userId: 1 })).toEqual({ password: "[REDACTED]", userId: 1 })
    })

    it("Error は message と stack を伏せて写し、Date は ISO 8601 の文字列にする", () => {
      const error = new Error("failed for taro@example.com")

      const redactedMetadata = redactMetadata({ at: new Date("2026-12-30T00:00:00.000Z"), error })

      expect(redactedMetadata).toEqual({
        at: "2026-12-30T00:00:00.000Z",
        error: { message: "failed for [REDACTED]", stack: expect.stringContaining("Error: failed for [REDACTED]") },
      })
      expect(JSON.stringify(redactedMetadata)).not.toContain("taro@example.com")
    })
  })

  describe("異常系", () => {
    it("自分を含むオブジェクトに戻る参照は [Circular] にし、同じオブジェクトを 2 か所から指す参照はそのまま写す", () => {
      const shared = { id: 1 }
      const parent: Record<string, unknown> = { first: shared, second: shared }
      parent.self = parent

      expect(redactMetadata(parent)).toEqual({ first: { id: 1 }, second: { id: 1 }, self: "[Circular]" })
    })
  })
})
