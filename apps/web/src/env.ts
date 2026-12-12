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

  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),

  /**
   * true なら、development 以外でもデザインの見本のページ（/design）とサイドメニューの項目を出す。
   * 空文字は設定の書き出しで値を空にしたときに来るので、無いのと同じに扱う
   */
  SHOW_DESIGN_MENU: z.enum(["", "false", "true"]).default("false").transform(value => value === "true"),

  /**
   * Vercel がビルドと実行のときに渡すデプロイの種類。Vercel の外（手元・CI）では無い
   */
  VERCEL_ENV: z.enum(["development", "preview", "production"]).optional(),
})

const result = webEnvSchema.safeParse(process.env)
if (!result.success) {
  console.error("❌ Invalid environment variables:")
  console.error(JSON.stringify(result.error.format(), null, 2))
  process.exit(1)
}

export const env = result.data

export type WebEnv = typeof env
