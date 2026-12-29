import { z } from "zod"

/**
 * 空文字を未設定（undefined）として読む、任意の文字列の env のスキーマを作る
 */
const optionalNonEmptyString = (schema: z.ZodString) => z.preprocess((value) => (value === "" ? undefined : value), schema.optional())

const STRIPE_ENV_KEYS = ["STRIPE_PRICE_ID_MONTHLY", "STRIPE_PRICE_ID_YEARLY", "STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET"] as const

const apiEnvSchema = z.object({
  /**
   * 読み上げの音声の URL の base（本番は CloudFront の URL）。
   * 未設定なら、開発では http://localhost:${PORT}/media（mediaRouter）、production では null（音声 API は pending を返し、起動時に warn）。
   * infra より先に本番へ出しても起動が止まらないよう必須にしない。空文字は未設定と同じ。
   * mobile の実機で確かめるときは http://<PC の LAN の IP>:8080/media にする
   */
  AUDIO_PUBLIC_URL_BASE: z.preprocess((value) => (value === "" ? undefined : value), z.string().url().optional()),

  /**
   * /media の配信元（apps/api からの相対。cron の AUDIO_STORAGE_LOCAL_DIR と同じリポジトリ直下の .storage/audio/）。production では使わない
   */
  AUDIO_STORAGE_LOCAL_DIR: z.string().min(1).default("../../.storage/audio"),

  /**
   * URL の取り込み（POST /api/admin/url-import）で、サイトに送る User-Agent に入れるサービスのトップの URL（`TechEnglishBot/1.0 (+{url})`）。
   * 未設定なら FRONTEND_URL を使う
   */
  COLLECT_WEB_CONTACT_URL: z.string().url().optional(),

  /**
   * 未指定時は packages/db 側でローカル開発用デフォルトにフォールバックする
   */
  DATABASE_URL: z.string().url().optional(),

  DATABASE_REPLICA_URL: z.string().url().optional(),

  /**
   * test 時に test DB へ切り替えるためのオーバーライド名
   */
  DB_NAME: z.string().optional(),

  /**
   * 行動イベントの送出先。queue は Queue に enqueue し、apps/worker が ClickHouse に書き込む。
   * none はイベントを捨てる（worker を動かさない環境で使う。minimal 構成で worker を作らない場合）。
   */
  EVENT_TRACKER_TYPE: z.enum(["none", "queue"]).default("queue"),

  /**
   * admin の今すぐ収集の送り先。queue は Queue に enqueue し、apps/worker が収集する。
   * none は今すぐ収集のルートを作らない（worker を動かさない環境。minimal 構成で worker を作らない場合）
   */
  SOURCE_COLLECTION_TYPE: z.enum(["none", "queue"]).default("queue"),

  /**
   * レスポンスを返す前にイベント送出の完了を待つか。
   * レスポンス後に実行環境が凍結される Lambda（minimal 構成）でだけ true にする。
   */
  FLUSH_EVENTS_BEFORE_RESPONSE: z
    .enum(["true", "false"])
    .transform((v) => v === "true")
    .default("false"),

  FRONTEND_URL: z.string().url().default("http://localhost:3000"),

  /**
   * admin のソース登録で GitHub（リポジトリの default branch・ライセンスの検出）を呼ぶときの token。
   * 任意（未設定でも認証無しの 60 req/h の範囲で動く）。公開リポジトリを読むだけなので権限は不要。
   * 名前は各環境の secret の登録（scripts/deploy/seed-secrets.sh）に合わせて変えない
   */
  GITHUB_LICENSE_TOKEN: z.string().optional(),

  /**
   * GitHub OAuth App の Client ID / Client Secret（POST /api/auth/github で code を token に交換する）
   * dev 環境では "dummy" でも起動できる（GitHub ログインだけが失敗する）ため optional 扱い
   */
  GITHUB_OAUTH_CLIENT_ID: z.string().default("dummy"),

  GITHUB_OAUTH_CLIENT_SECRET: z.string().default("dummy"),

  /**
   * dev 環境では "dummy" でも動くため optional 扱い
   */
  GOOGLE_CLIENT_ID: z.string().default("dummy"),

  GOOGLE_CLIENT_SECRET: z.string().default("dummy"),

  /**
   * 下書き（status: draft）の文法の章も返すか。無ければ NODE_ENV が production でないときだけ返す（ローカルで下書きを画面で確かめるため）
   */
  GRAMMAR_SHOW_DRAFTS: z
    .enum(["true", "false"])
    .transform((value) => value === "true")
    .optional(),

  JWT_ACCESS_EXPIRATION: z.string().default("15m"),

  JWT_ACCESS_SECRET: z.string().min(32),

  JWT_ADMIN_ACCESS_SECRET: z.string().min(32),

  JWT_ADMIN_REFRESH_SECRET: z.string().min(32),

  JWT_REFRESH_EXPIRATION: z.string().default("7d"),

  JWT_REFRESH_SECRET: z.string().min(32),

  LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]).default("info"),

  LOGGER_TYPE: z.enum(["pino", "winston", "console", "silent"]).default("pino"),

  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),

  /**
   * OpenTelemetry の送り先（OTLP）。無ければ SDK を起動しない。空文字は未設定と同じ
   */
  OTEL_EXPORTER_OTLP_ENDPOINT: optionalNonEmptyString(z.string().url()),

  OTEL_SDK_DISABLED: z
    .enum(["true", "false"])
    .transform((v) => v === "true")
    .default("false"),

  /**
   * 全員を Pro 相当にする期間の終わり（時差の付いた ISO 8601。例 2027-01-31T00:00:00+09:00）。未設定なら全員 Pro の期間は無い。
   * ユーザーごとの行は作らない（期間が終わったときに行を消して回らずに済むため）。空文字は未設定と同じ。
   * production では必須で、全員 Pro の期間を設けないときは過去の日時を入れる
   */
  PLAN_PROMO_PRO_UNTIL: z.preprocess(
    (value) => (value === "" ? undefined : value),
    z
      .string()
      .datetime({ offset: true })
      /**
       * datetime() は時差の範囲を見ないので、+24:00 のような new Date() で読めない値を通してしまい、全員 Pro の期間が黙って無くなる
       */
      .refine((value) => !Number.isNaN(Date.parse(value)), { message: "Invalid date" })
      .optional(),
  ),

  PORT: z.coerce.number().int().positive().default(8080),

  /**
   * 未設定時は @repo/redis が localhost デフォルトを使う
   */
  REDIS_URL: z.string().url().optional(),

  /**
   * Stripe の月額・年額の Price の ID、秘密の鍵（制限付きの鍵 rk_ も可）、webhook の署名の鍵。4 つとも入れるか、4 つとも入れない。
   * 入れない環境では、決済の API（/api/billing/*）だけが 503 を返し、ほかの API は動く。production 以外ではテスト環境の鍵だけを受ける
   */
  STRIPE_PRICE_ID_MONTHLY: optionalNonEmptyString(z.string().startsWith("price_")),

  STRIPE_PRICE_ID_YEARLY: optionalNonEmptyString(z.string().startsWith("price_")),

  STRIPE_SECRET_KEY: optionalNonEmptyString(z.string().regex(/^(sk|rk)_(test|live)_/)),

  STRIPE_WEBHOOK_SECRET: optionalNonEmptyString(z.string().startsWith("whsec_")),

  /**
   * OTLP で送るアプリのログの最低のレベル。stdout に出すログと、SDK 自身のログ（`OTEL_LOG_LEVEL`）には効かない
   */
  TELEMETRY_LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]).default("warn"),

  /**
   * web と共有する秘密（web の `WEB_CLIENT_IP_SECRET` と同じ値）。あれば、web のサーバーが同じ秘密と一緒に header で渡した利用者の IP で
   * レート制限を数える。無ければその header を見ず、接続元の IP（`req.ip`）で数える。空文字は未設定と同じ
   */
  WEB_CLIENT_IP_SECRET: optionalNonEmptyString(z.string().min(32)),
})
  /**
   * JWT の鍵 4 つのうち同じ値があれば起動を止める。写し間違えると、一般ユーザーのトークンが admin の API を通ったり、
   * refresh token が access token として通ったりする。production で PLAN_PROMO_PRO_UNTIL が無いとき、
   * Stripe の env が一部だけのとき、production 以外で Stripe の本番の鍵のときも起動を止める
   */
  .superRefine((env, ctx) => {
    const keys = ["JWT_ACCESS_SECRET", "JWT_REFRESH_SECRET", "JWT_ADMIN_ACCESS_SECRET", "JWT_ADMIN_REFRESH_SECRET"] as const
    keys.forEach((key, index) => {
      const duplicate = keys.slice(0, index).find((other) => env[other] === env[key])
      if (duplicate) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: `${key} は ${duplicate} と別の値にする`, path: [key] })
      }
    })
    /**
     * 入れ忘れると、購読の無い全員に Free の 1 日の上限がかかったまま気づけないので、起動を止める
     */
    if (env.NODE_ENV === "production" && env.PLAN_PROMO_PRO_UNTIL === undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "production では PLAN_PROMO_PRO_UNTIL を入れる（全員 Pro の期間を設けないときは過去の日時）",
        path: ["PLAN_PROMO_PRO_UNTIL"],
      })
    }
    /**
     * 一部だけだと、申し込みはできても webhook を受けられない（Pro にならない）といった半端な状態で動いてしまう
     */
    const missingStripeKeys = STRIPE_ENV_KEYS.filter((key) => env[key] === undefined)
    if (missingStripeKeys.length > 0 && missingStripeKeys.length < STRIPE_ENV_KEYS.length) {
      missingStripeKeys.forEach((key) => {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Stripe の env は 4 つとも入れるか、4 つとも入れない", path: [key] })
      })
    }
    if (env.NODE_ENV !== "production" && env.STRIPE_SECRET_KEY !== undefined && !/^(sk|rk)_test_/.test(env.STRIPE_SECRET_KEY)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "production 以外では Stripe のテスト環境の鍵を使う", path: ["STRIPE_SECRET_KEY"] })
    }
  })

const result = apiEnvSchema.safeParse(process.env)
if (!result.success) {
  console.error("❌ Invalid environment variables:")
  console.error(JSON.stringify(result.error.format(), null, 2))
  process.exit(1)
}

export const env = result.data

export type ApiEnv = typeof env

export const forTesting = { apiEnvSchema }
