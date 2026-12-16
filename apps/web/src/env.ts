import "server-only"

import { z } from "zod"

const webEnvSchema = z.object({
  /**
   * Express API の origin
   */
  API_URL: z.string().url().default("http://localhost:8080"),

  /**
   * 開発のときだけ、API を呼ぶ前に待つミリ秒。読み込み中の表示を確かめるため
   */
  DEV_API_DELAY_MS: z.coerce.number().int().min(0).max(10000).default(0),

  /**
   * GitHub OAuth App の Client ID（認可 URL の構築に使用）。Client Secret は api だけが持つ
   */
  GITHUB_OAUTH_CLIENT_ID: z.string().default("dummy"),

  GOOGLE_CLIENT_ID: z.string().default("dummy"),

  /**
   * web 自身の origin（OAuth の redirect_uri を組み立てるのに使う）
   */
  NEXT_PUBLIC_APP_URL: z.string().url(),

  /**
   * true なら、法務の文書に【】の印（オーナーが埋めるところ）が残っているとビルドを落とす。本番の Vercel のプロジェクトにだけ置く。
   * `VERCEL_ENV=production` では見ない。dev 用の Vercel のプロジェクトを分けると、そちらの main のデプロイも production になるため。
   * 手元の `pnpm build`（Lighthouse を測る）とプレビューは、下書きの文面のままでも通す
   */
  LEGAL_PLACEHOLDER_CHECK: z.enum(["", "false", "true"]).default("false").transform(value => value === "true"),

  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),

  /**
   * true なら、development 以外でもデザインの見本のページ（/design）とサイドメニューの項目を出す。
   * 空文字は設定の書き出しで値を空にしたときに来るので、無いのと同じに扱う
   */
  SHOW_DESIGN_MENU: z.enum(["", "false", "true"]).default("false").transform(value => value === "true"),

  /**
   * api と共有する秘密（api の `WEB_CLIENT_IP_SECRET` と同じ値）。あれば、api を呼ぶときに利用者の IP とこの秘密を header で渡し、
   * api はその IP でレート制限を数える。無ければ渡さない（api は web のサーバーの IP で数える）。空文字は未設定と同じ。
   * Vercel で動かすときだけ入れる。利用者の IP は Vercel が入れる `x-vercel-forwarded-for` から取るので、Vercel の外では利用者が偽れる
   */
  WEB_CLIENT_IP_SECRET: z.preprocess(value => (value === "" ? undefined : value), z.string().min(32).optional()),
})

const result = webEnvSchema.safeParse(process.env)
if (!result.success) {
  console.error("❌ Invalid environment variables:")
  console.error(JSON.stringify(result.error.format(), null, 2))
  process.exit(1)
}

export const env = result.data

export type WebEnv = typeof env
