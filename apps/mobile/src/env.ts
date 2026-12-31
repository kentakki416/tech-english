import { z } from "zod"

/**
 * mobile の環境変数のスキーマ。EXPO_PUBLIC_* はバンドルに入ってアプリから読めるので、秘密の値は置かない
 */
const mobileEnvSchema = z.object({
  /**
   * Express API の origin。実機からは localhost に届かないので、開発では LAN の IP にする（例: `http://192.168.3.13:8080`）
   */
  EXPO_PUBLIC_API_URL: z.string().url(),
  /**
   * GitHub OAuth App の Client ID。web と同じ OAuth App を使い、Client Secret は api だけが持つ
   */
  EXPO_PUBLIC_GITHUB_OAUTH_CLIENT_ID: z.string().min(1),
  /**
   * web の origin。GitHub ログインの redirect_uri（`{web}/api/auth/callback/github/mobile`）にするので、GitHub OAuth App の callback URL と
   * host をそろえる（local は `http://localhost:3000`）。プランの画面（`{web}/settings/plan`）と法務の画面（`{web}/legal/app/{slug}`）を開くのにも使う
   */
  EXPO_PUBLIC_WEB_URL: z.string().url(),
})

// babel-preset-expo は process.env.EXPO_PUBLIC_* の形の参照だけをビルド時に置き換えるので、process.env を丸ごと渡さずにキーを 1 つずつ書く
const result = mobileEnvSchema.safeParse({
  EXPO_PUBLIC_API_URL: process.env.EXPO_PUBLIC_API_URL,
  EXPO_PUBLIC_GITHUB_OAUTH_CLIENT_ID: process.env.EXPO_PUBLIC_GITHUB_OAUTH_CLIENT_ID,
  EXPO_PUBLIC_WEB_URL: process.env.EXPO_PUBLIC_WEB_URL,
})

if (!result.success) {
  // React Native には process.exit が無いので、throw して起動を止める
  throw new Error(
    `Invalid environment variables (apps/mobile/.env.local を確認してください):\n${JSON.stringify(result.error.format(), null, 2)}`,
  )
}

export const env = result.data

export type MobileEnv = typeof env
